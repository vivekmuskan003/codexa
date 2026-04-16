import { Request, Response } from 'express';
import { AdminRequest } from '../middleware/admin.middleware';
import { prisma } from '../lib/prisma';
import { redisService } from '../services/redis.service';
import { stripeService } from '../services/stripe.service';
import { emailService } from '../services/email.service';
import { signAdminToken } from '../middleware/admin.middleware';
import { logger } from '../utils/logger';

export const adminController = {
  async login(req: Request, res: Response): Promise<void> {
    const { email, password } = req.body;
    const ip = req.ip || '0.0.0.0';

    // Check failed attempts
    const failKey = `admin_fail:${ip}`;
    const fails = await redisService.get<number>(failKey) || 0;
    if (fails >= 5) {
      res.status(429).json({ error: 'rate_limited', message: 'Too many failed attempts. Try again in 30 minutes.' });
      return;
    }

    const fail = async () => {
      await prisma.failedLoginAttempt.create({ data: { email, ip, isAdmin: true } });
      const newFails = await redisService.incr(failKey);
      if (newFails === 1) await redisService.expire(failKey, 1800);
      res.status(401).json({ error: 'invalid_credentials', message: 'Invalid credentials' });
    };

    // All must match — compare directly against env vars
    const emailMatch    = email    === process.env.ADMIN_EMAIL;
    const passwordMatch = password === process.env.ADMIN_PASSWORD;

    if (!emailMatch || !passwordMatch) { await fail(); return; }

    // Clear fail counter on success
    await redisService.del(failKey);

    // Upsert admin user record
    let admin = await prisma.adminUser.findUnique({ where: { email } });
    if (!admin) {
      admin = await prisma.adminUser.create({
        data: { email, passwordHash: '', name: 'Super Admin', isSuperAdmin: true, isActive: true },
      });
    }

    // Sign a JWT — no Redis needed, works across proxy
    const token = signAdminToken(admin.id);
    await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });

    res.cookie('admin_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 4 * 60 * 60 * 1000,
    });

    res.json({ message: 'Authenticated', token, admin: { id: admin.id, name: admin.name, email: admin.email, isSuperAdmin: admin.isSuperAdmin } });
  },

  async logout(req: AdminRequest, res: Response): Promise<void> {
    const token = req.cookies?.admin_session;
    if (token) await redisService.deleteAdminSession(token);
    res.clearCookie('admin_session');
    res.json({ message: 'Logged out' });
  },

  async extendSession(req: AdminRequest, res: Response): Promise<void> {
    const token = req.cookies?.admin_session;
    if (token) await redisService.extendAdminSession(token);
    res.json({ message: 'Session extended' });
  },

  async getDashboard(req: AdminRequest, res: Response): Promise<void> {
    const [totalUsers, proSubs, teamSubs, totalSessions, totalCost, recentSignups] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { plan: 'PRO' } }),
      prisma.user.count({ where: { plan: 'TEAM' } }),
      prisma.session.count(),
      prisma.apiUsage.aggregate({ _sum: { costUsd: true } }),
      prisma.user.findMany({ orderBy: { createdAt: 'desc' }, take: 10, select: { id: true, name: true, email: true, plan: true, createdAt: true } }),
    ]);

    res.json({ totalUsers, proSubs, teamSubs, totalSessions, totalCost: totalCost._sum.costUsd || 0, recentSignups });
  },

  async getUsers(req: AdminRequest, res: Response): Promise<void> {
    const { page = '1', limit = '50', search, plan, status } = req.query as Record<string, string>;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where: Record<string, unknown> = {};
    if (search) where.OR = [{ name: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }];
    if (plan) where.plan = plan;
    if (status === 'suspended') where.isSuspended = true;
    if (status === 'active') where.isSuspended = false;

    const [users, total] = await Promise.all([
      prisma.user.findMany({ where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' } }),
      prisma.user.count({ where }),
    ]);

    res.json({ users, total });
  },

  async getUser(req: AdminRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    const user = await prisma.user.findUnique({
      where: { id },
      include: { preferences: true, sessions: { take: 50, orderBy: { createdAt: 'desc' } }, apiUsage: { take: 100 } },
    });
    if (!user) { res.status(404).json({ error: 'not_found' }); return; }
    res.json(user);
  },

  async updateUser(req: AdminRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    const { name, email, plan, requestsLimit, isSuspended, suspendedReason, adminNotes } = req.body;
    const user = await prisma.user.update({
      where: { id },
      data: { name, email, plan, requestsLimit, isSuspended, suspendedReason, adminNotes },
    });
    res.json(user);
  },

  async deleteUser(req: AdminRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) { res.status(404).json({ error: 'not_found' }); return; }
    // Hard delete — cascade removes sessions, usage, etc.
    await prisma.user.delete({ where: { id } });
    await prisma.adminLog.create({
      data: { adminId: req.admin!.id, action: 'DELETE_USER', targetType: 'User', targetId: id, details: { email: user.email } },
    });
    res.json({ message: 'User deleted' });
  },

  async upgradePlan(req: AdminRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    const { plan } = req.body;
    if (!['FREE', 'PRO', 'TEAM'].includes(plan)) {
      res.status(400).json({ error: 'invalid_plan' }); return;
    }
    const user = await prisma.user.update({
      where: { id },
      data: {
        plan,
        requestsLimit: plan === 'FREE' ? 50 : 999999,
        subscriptionStatus: plan === 'FREE' ? null : 'active',
      },
    });
    await prisma.adminLog.create({
      data: { adminId: req.admin!.id, action: 'UPGRADE_PLAN', targetType: 'User', targetId: id, details: { plan, email: user.email } },
    });
    res.json({ message: `Plan updated to ${plan}`, user });
  },

  async sendUserEmail(req: AdminRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    const { subject, message } = req.body;
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) { res.status(404).json({ error: 'not_found' }); return; }

    await emailService.sendAdminReply(user.email, 'Admin message', message);
    res.json({ message: 'Email sent' });
  },

  async getPayments(req: AdminRequest, res: Response): Promise<void> {
    const { page = '1', status, userId } = req.query as Record<string, string>;
    const skip = (parseInt(page) - 1) * 50;
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (userId) where.userId = userId;

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        skip,
        take: 50,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true, email: true, plan: true } } },
      }),
      prisma.payment.count({ where }),
    ]);

    const revenue = await prisma.payment.aggregate({
      where: { status: 'paid' },
      _sum: { amountINR: true },
      _count: { id: true },
    });

    res.json({ payments, total, revenue });
  },

  async getAiUsage(req: AdminRequest, res: Response): Promise<void> {    const { days = '30' } = req.query as { days: string };
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));

    const [total, byProvider, byFeature, topUsers] = await Promise.all([
      prisma.apiUsage.aggregate({ where: { createdAt: { gte: since } }, _sum: { totalTokens: true, costUsd: true }, _count: { id: true } }),
      prisma.apiUsage.groupBy({ by: ['aiProvider'], where: { createdAt: { gte: since } }, _sum: { totalTokens: true, costUsd: true }, _count: { id: true } }),
      prisma.apiUsage.groupBy({ by: ['feature'], where: { createdAt: { gte: since } }, _sum: { totalTokens: true, costUsd: true }, _count: { id: true } }),
      prisma.apiUsage.groupBy({ by: ['userId'], where: { createdAt: { gte: since } }, _sum: { totalTokens: true, costUsd: true }, _count: { id: true }, orderBy: { _sum: { totalTokens: 'desc' } }, take: 20 }),
    ]);

    res.json({ total, byProvider, byFeature, topUsers });
  },

  async getFeedback(req: AdminRequest, res: Response): Promise<void> {
    const { page = '1', status, type } = req.query as Record<string, string>;
    const skip = (parseInt(page) - 1) * 20;
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (type) where.type = type;

    const [feedback, total] = await Promise.all([
      prisma.feedback.findMany({ where, skip, take: 20, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true, email: true } } } }),
      prisma.feedback.count({ where }),
    ]);
    res.json({ feedback, total });
  },

  async replyFeedback(req: AdminRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    const { reply, status } = req.body;
    const feedback = await prisma.feedback.update({
      where: { id },
      data: { adminReply: reply, status: status || 'RESOLVED' },
      include: { user: { select: { email: true } } },
    });

    if (feedback.user?.email) {
      await emailService.sendAdminReply(feedback.user.email, feedback.message, reply);
    } else if (feedback.email) {
      await emailService.sendAdminReply(feedback.email, feedback.message, reply);
    }

    res.json(feedback);
  },

  async getSiteSettings(req: AdminRequest, res: Response): Promise<void> {
    const settings = await prisma.siteSettings.findFirst();
    res.json(settings);
  },

  async updateSiteSettings(req: AdminRequest, res: Response): Promise<void> {
    const existing = await prisma.siteSettings.findFirst();
    if (!existing) {
      const created = await prisma.siteSettings.create({ data: req.body });
      res.json(created);
      return;
    }
    const updated = await prisma.siteSettings.update({ where: { id: existing.id }, data: req.body });
    res.json(updated);
  },

  async getAnnouncements(req: AdminRequest, res: Response): Promise<void> {
    const announcements = await prisma.announcement.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(announcements);
  },

  async createAnnouncement(req: AdminRequest, res: Response): Promise<void> {
    const announcement = await prisma.announcement.create({ data: req.body });
    res.status(201).json(announcement);
  },

  async updateAnnouncement(req: AdminRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    const announcement = await prisma.announcement.update({ where: { id }, data: req.body });
    res.json(announcement);
  },

  async deleteAnnouncement(req: AdminRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    await prisma.announcement.delete({ where: { id } });
    res.json({ message: 'Deleted' });
  },

  async getLogs(req: AdminRequest, res: Response): Promise<void> {
    const { type = 'admin', page = '1' } = req.query as Record<string, string>;
    const skip = (parseInt(page) - 1) * 50;

    if (type === 'admin') {
      const logs = await prisma.adminLog.findMany({ skip, take: 50, orderBy: { createdAt: 'desc' }, include: { admin: { select: { name: true, email: true } } } });
      res.json(logs);
    } else if (type === 'ai') {
      const logs = await prisma.apiUsage.findMany({ skip, take: 50, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true, email: true } } } });
      res.json(logs);
    } else {
      res.json([]);
    }
  },

  async getSubscriptions(req: AdminRequest, res: Response): Promise<void> {
    const { status } = req.query as { status: string };
    const where: Record<string, unknown> = {};
    if (status === 'active') where.subscriptionStatus = 'active';
    if (status === 'trialing') where.subscriptionStatus = 'trialing';
    if (status === 'past_due') where.subscriptionStatus = 'past_due';
    if (status === 'cancelled') where.plan = 'FREE';

    const users = await prisma.user.findMany({
      where: { ...where, stripeSubscriptionId: { not: null } },
      select: { id: true, name: true, email: true, plan: true, subscriptionStatus: true, stripeCustomerId: true, stripeSubscriptionId: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  },

  async applyDiscount(req: AdminRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    const { couponId } = req.body;
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user?.stripeSubscriptionId) { res.status(400).json({ error: 'no_subscription' }); return; }
    await stripeService.applyDiscount(user.stripeSubscriptionId, couponId);
    res.json({ message: 'Discount applied' });
  },

  async issueRefund(req: AdminRequest, res: Response): Promise<void> {
    const { paymentIntentId, amount } = req.body;
    await stripeService.issueRefund(paymentIntentId, amount);
    res.json({ message: 'Refund issued' });
  },
};
