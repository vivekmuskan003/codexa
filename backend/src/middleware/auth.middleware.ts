import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    plan: string;
    role: string;
  };
}

export async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'unauthorized', message: 'No token provided' });
      return;
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      res.status(500).json({ error: 'server_error', message: 'JWT secret not configured' });
      return;
    }

    const decoded = jwt.verify(token, secret) as { userId: string; email: string };

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, plan: true, role: true, isActive: true, isSuspended: true },
    });

    if (!user || !user.isActive) {
      res.status(401).json({ error: 'unauthorized', message: 'User not found or inactive' });
      return;
    }

    if (user.isSuspended) {
      res.status(403).json({ error: 'suspended', message: 'Your account has been suspended' });
      return;
    }

    req.user = { id: user.id, email: user.email, plan: user.plan, role: user.role };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'token_expired', message: 'Token expired' });
      return;
    }
    res.status(401).json({ error: 'unauthorized', message: 'Invalid token' });
  }
}

export function optionalAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    next();
    return;
  }
  authMiddleware(req, res, next);
}
