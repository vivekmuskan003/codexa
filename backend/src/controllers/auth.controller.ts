import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { emailService } from '../services/email.service';
import { stripeService } from '../services/stripe.service';
import { generateToken } from '../utils/helpers';
import { getClientIp } from '../utils/helpers';
import { signupSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from '../utils/validators';
import { logger } from '../utils/logger';
import { redisService } from '../services/redis.service';

function generateJwt(userId: string, email: string): string {
  return jwt.sign({ userId, email }, process.env.JWT_SECRET!, {
    expiresIn: (process.env.JWT_EXPIRES_IN || '1h') as string,
  } as jwt.SignOptions);
}

function generateRefreshToken(userId: string): string {
  return jwt.sign({ userId }, process.env.REFRESH_TOKEN_SECRET!, {
    expiresIn: (process.env.REFRESH_TOKEN_EXPIRES_IN || '30d') as string,
  } as jwt.SignOptions);
}

export const authController = {
  async signup(req: Request, res: Response): Promise<void> {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'validation', message: parsed.error.errors[0].message });
      return;
    }

    const { name, email, password } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ error: 'conflict', message: 'An account with this email already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const verifyToken = generateToken();

    // Create Stripe customer
    let stripeCustomerId: string | undefined;
    try {
      stripeCustomerId = await stripeService.createCustomer(email, name, 'pending');
    } catch (err) {
      logger.warn('Stripe customer creation failed:', err);
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        stripeCustomerId,
        requestsLimit: 50,
      },
    });

    // Update Stripe customer with real userId
    if (stripeCustomerId) {
      try {
        await stripeService.createCustomer(email, name, user.id);
      } catch {}
    }

    // Store verify token in Redis (24h)
    await redisService.set(`verify_email:${verifyToken}`, user.id, 86400);

    // Log token in dev so you can test without email delivery
    if (process.env.NODE_ENV === 'development') {
      logger.info(`[DEV] Email verify token for ${email}: ${verifyToken}`);
      logger.info(`[DEV] Verify URL: ${process.env.APP_URL}/verify-email?token=${verifyToken}`);
    }

    // Create default preferences
    await prisma.userPreferences.create({ data: { userId: user.id } });

    // In development, auto-activate the account so login works without email verification
    if (process.env.NODE_ENV === 'development') {
      await prisma.user.update({ where: { id: user.id }, data: { isActive: true } });
    }

    // Send welcome + verify emails
    await emailService.sendWelcome(email, name).catch(() => {});
    await emailService.sendVerifyEmail(email, verifyToken).catch((err) => {
      logger.error('Failed to send verify email:', err);
    });

    res.status(201).json({ message: 'Account created. Please check your email to verify your account.' });
  },

  async login(req: Request, res: Response): Promise<void> {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'validation', message: 'Invalid credentials' });
      return;
    }

    const { email, password, rememberMe } = parsed.data;
    const ip = getClientIp(req as unknown as { headers: Record<string, string | string[] | undefined>; socket: { remoteAddress?: string } });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: 'invalid_credentials', message: 'Invalid email or password' });
      return;
    }

    if (user.isSuspended) {
      res.status(403).json({ error: 'suspended', message: 'Your account has been suspended' });
      return;
    }

    // Verify password
    if (!user.passwordHash) {
      res.status(401).json({ error: 'invalid_credentials', message: 'This account uses OAuth login. Please sign in with GitHub or Google.' });
      return;
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      res.status(401).json({ error: 'invalid_credentials', message: 'Invalid email or password' });
      return;
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), lastLoginIp: ip },
    });

    const accessToken = generateJwt(user.id, user.email);
    const refreshTokenValue = generateRefreshToken(user.id);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (rememberMe ? 30 : 1));

    await prisma.refreshToken.create({
      data: { userId: user.id, token: refreshTokenValue, expiresAt },
    });

    res.cookie('refresh_token', refreshTokenValue, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000,
    });

    res.json({
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        plan: user.plan,
        role: user.role,
        avatarUrl: user.avatarUrl,
        onboardingComplete: user.onboardingComplete,
      },
    });
  },

  async refresh(req: Request, res: Response): Promise<void> {
    const token = req.cookies?.refresh_token;
    if (!token) {
      res.status(401).json({ error: 'no_token', message: 'No refresh token' });
      return;
    }

    try {
      const decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET!) as { userId: string };
      const stored = await prisma.refreshToken.findUnique({ where: { token } });

      if (!stored || stored.expiresAt < new Date()) {
        res.status(401).json({ error: 'token_expired', message: 'Refresh token expired' });
        return;
      }

      const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
      if (!user) {
        res.status(401).json({ error: 'user_not_found', message: 'User not found' });
        return;
      }

      const accessToken = generateJwt(user.id, user.email);
      res.json({ accessToken });
    } catch {
      res.status(401).json({ error: 'invalid_token', message: 'Invalid refresh token' });
    }
  },

  async logout(req: Request, res: Response): Promise<void> {
    const token = req.cookies?.refresh_token;
    if (token) {
      await prisma.refreshToken.deleteMany({ where: { token } });
    }
    res.clearCookie('refresh_token');
    res.json({ message: 'Logged out' });
  },

  async verifyEmail(req: Request, res: Response): Promise<void> {
    const { token } = req.query as { token: string };
    if (!token) {
      res.status(400).json({ error: 'missing_token', message: 'Token required' });
      return;
    }

    const userId = await redisService.get<string>(`verify_email:${token}`);
    if (!userId) {
      res.status(400).json({ error: 'invalid_token', message: 'Invalid or expired token' });
      return;
    }

    await prisma.user.update({ where: { id: userId }, data: { isActive: true } });
    await redisService.del(`verify_email:${token}`);

    res.json({ message: 'Email verified successfully' });
  },

  async forgotPassword(req: Request, res: Response): Promise<void> {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'validation', message: 'Valid email required' });
      return;
    }

    const { email } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });

    // Always return success to prevent email enumeration
    if (user) {
      const token = generateToken();
      await redisService.set(`reset_password:${token}`, user.id, 3600);
      // Log token in dev so you can test without email delivery
      if (process.env.NODE_ENV === 'development') {
        logger.info(`[DEV] Password reset token for ${email}: ${token}`);
        logger.info(`[DEV] Reset URL: ${process.env.APP_URL}/reset-password?token=${token}`);
      }
      await emailService.sendResetPassword(email, token).catch((err) => {
        logger.error('Failed to send reset email:', err);
      });
    }

    res.json({ message: 'If an account exists with this email, a reset link has been sent.' });
  },

  async resetPassword(req: Request, res: Response): Promise<void> {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'validation', message: parsed.error.errors[0].message });
      return;
    }

    const { token, password } = parsed.data;
    const userId = await redisService.get<string>(`reset_password:${token}`);

    if (!userId) {
      res.status(400).json({ error: 'invalid_token', message: 'Invalid or expired reset token' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.update({
      where: { id: userId },
      data: { updatedAt: new Date() },
    });

    await redisService.del(`reset_password:${token}`);
    await emailService.sendPasswordChanged(user.email);

    res.json({ message: 'Password reset successfully' });
  },

  async me(req: Request & { user?: { id: string } }, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { preferences: true },
    });

    if (!user) {
      res.status(404).json({ error: 'not_found' });
      return;
    }

    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      plan: user.plan,
      role: user.role,
      requestsUsed: user.requestsUsed,
      requestsLimit: user.requestsLimit,
      onboardingComplete: user.onboardingComplete,
      githubUsername: user.githubUsername,
      preferences: user.preferences,
      teamId: user.teamId,
      createdAt: user.createdAt,
    });
  },
};
