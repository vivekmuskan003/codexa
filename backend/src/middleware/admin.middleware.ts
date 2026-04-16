import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

export interface AdminRequest extends Request {
  admin?: {
    id: string;
    email: string;
    name: string;
    isSuperAdmin: boolean;
  };
}

const ADMIN_JWT_SECRET = process.env.JWT_SECRET + '_admin';

export function signAdminToken(adminId: string): string {
  return jwt.sign({ adminId, type: 'admin' }, ADMIN_JWT_SECRET, { expiresIn: '4h' });
}

export async function adminMiddleware(req: AdminRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = req.cookies?.admin_session || req.headers['x-admin-token'] as string;

    if (!token) {
      res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials' });
      return;
    }

    let payload: { adminId: string; type: string };
    try {
      payload = jwt.verify(token, ADMIN_JWT_SECRET) as { adminId: string; type: string };
    } catch {
      res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials' });
      return;
    }

    if (payload.type !== 'admin') {
      res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials' });
      return;
    }

    const admin = await prisma.adminUser.findUnique({
      where: { id: payload.adminId },
      select: { id: true, email: true, name: true, isSuperAdmin: true, isActive: true },
    });

    if (!admin || !admin.isActive) {
      res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials' });
      return;
    }

    req.admin = { id: admin.id, email: admin.email, name: admin.name, isSuperAdmin: admin.isSuperAdmin };
    next();
  } catch (err) {
    logger.error('Admin middleware error:', err);
    res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials' });
  }
}
