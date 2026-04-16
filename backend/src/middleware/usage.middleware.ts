import { Response, NextFunction } from 'express';
import { Feature } from '@prisma/client';
import { AuthRequest } from './auth.middleware';
import { prisma } from '../lib/prisma';
import { redisService } from '../services/redis.service';

const DAILY_LIMITS: Record<string, Record<string, number>> = {
  FREE: {
    CODE_REVIEW: 5,
    DOC_GENERATOR: 5,
    ERROR_EXPLAINER: 10,
    TEST_WRITER: 3,
    SQL_BUILDER: 10,
  },
};

const PLAN_LOCKED: Record<string, string[]> = {
  FREE: ['STACK_MIGRATOR', 'SECURITY_SCANNER'],
  PRO: [],
  TEAM: [],
};

export function usageMiddleware(feature: Feature) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
      return;
    }

    const { id: userId, plan } = req.user;

    // Check if feature is locked for this plan
    const locked = PLAN_LOCKED[plan] || [];
    if (locked.includes(feature)) {
      res.status(403).json({
        error: 'plan_required',
        message: `${feature} requires a Pro or Team plan`,
        upgradeUrl: '/billing',
      });
      return;
    }

    // PRO and TEAM have unlimited requests
    if (plan === 'PRO' || plan === 'TEAM') {
      next();
      return;
    }

    // FREE plan: check monthly limit
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { requestsUsed: true, requestsLimit: true },
    });

    if (!user) {
      res.status(401).json({ error: 'unauthorized', message: 'User not found' });
      return;
    }

    if (user.requestsUsed >= user.requestsLimit) {
      res.status(429).json({
        error: 'limit_reached',
        message: `You've used all ${user.requestsLimit} monthly requests. Upgrade to Pro for unlimited access.`,
        upgradeUrl: '/billing',
      });
      return;
    }

    // Check daily limit for FREE plan
    const dailyLimits = DAILY_LIMITS['FREE'];
    const dailyLimit = dailyLimits[feature];

    if (dailyLimit !== undefined) {
      const dailyUsed = await redisService.getDailyUsage(userId, feature);
      if (dailyUsed >= dailyLimit) {
        res.status(429).json({
          error: 'daily_limit_reached',
          message: `You've reached the daily limit of ${dailyLimit} for ${feature}. Resets at midnight UTC.`,
          upgradeUrl: '/billing',
        });
        return;
      }
    }

    next();
  };
}

export async function incrementUsage(userId: string, feature: Feature): Promise<void> {
  // Increment daily Redis counter
  await redisService.incrementDailyUsage(userId, feature);

  // Increment monthly DB counter
  await prisma.user.update({
    where: { id: userId },
    data: { requestsUsed: { increment: 1 } },
  });
}
