import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';

export function requirePlan(...plans: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
      return;
    }
    if (!plans.includes(req.user.plan)) {
      res.status(403).json({
        error: 'plan_required',
        message: `This feature requires one of: ${plans.join(', ')} plan`,
        upgradeUrl: '/billing',
      });
      return;
    }
    next();
  };
}
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user || (req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN')) {
    res.status(403).json({ error: 'forbidden', message: 'Admin access required' });
    return;
  }
  next();
}
