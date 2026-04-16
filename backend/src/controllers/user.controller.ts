import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { prisma } from '../lib/prisma';
import { updateProfileSchema, updatePreferencesSchema, rateSessionSchema } from '../utils/validators';
import { generateApiKey, hashApiKey } from '../utils/helpers';

export const userController = {
  async getProfile(req: AuthRequest, res: Response): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: { preferences: true, team: { select: { id: true, name: true, slug: true } } },
    });
    if (!user) { res.status(404).json({ error: 'not_found' }); return; }
    res.json(user);
  },

  async updateProfile(req: AuthRequest, res: Response): Promise<void> {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: 'validation', message: parsed.error.errors[0].message }); return; }

    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: parsed.data,
    });
    res.json({ id: user.id, name: user.name, email: user.email });
  },

  async updatePreferences(req: AuthRequest, res: Response): Promise<void> {
    const parsed = updatePreferencesSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: 'validation', message: parsed.error.errors[0].message }); return; }

    const prefs = await prisma.userPreferences.upsert({
      where: { userId: req.user!.id },
      update: parsed.data,
      create: { userId: req.user!.id, ...parsed.data },
    });
    res.json(prefs);
  },

  async completeOnboarding(req: AuthRequest, res: Response): Promise<void> {
    const { role, languages } = req.body;
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { onboardingComplete: true, onboardingRole: role, preferredLanguages: languages || [] },
    });
    res.json({ message: 'Onboarding complete' });
  },

  async getSessions(req: AuthRequest, res: Response): Promise<void> {
    const { page = '1', limit = '20', feature, language } = req.query as Record<string, string>;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where: Record<string, unknown> = { userId: req.user!.id };
    if (feature) where.feature = feature;
    if (language) where.language = language;

    const [sessions, total] = await Promise.all([
      prisma.session.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.session.count({ where }),
    ]);

    res.json({ sessions, total, page: parseInt(page), limit: parseInt(limit) });
  },

  async getSession(req: AuthRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    const session = await prisma.session.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!session) { res.status(404).json({ error: 'not_found' }); return; }
    res.json(session);
  },

  async deleteSession(req: AuthRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    await prisma.session.deleteMany({ where: { id, userId: req.user!.id } });
    res.json({ message: 'Session deleted' });
  },

  async rateSession(req: AuthRequest, res: Response): Promise<void> {
    const parsed = rateSessionSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: 'validation' }); return; }

    const id = req.params.id as string;
    await prisma.session.updateMany({
      where: { id, userId: req.user!.id },
      data: { rating: parsed.data.rating },
    });
    res.json({ message: 'Rating saved' });
  },

  async generateApiKey(req: AuthRequest, res: Response): Promise<void> {
    if (req.user!.plan === 'FREE') {
      res.status(403).json({ error: 'plan_required', message: 'API access requires Pro plan' });
      return;
    }

    const key = generateApiKey();
    const hashed = hashApiKey(key);

    await prisma.user.update({ where: { id: req.user!.id }, data: { apiKey: hashed } });

    // Return the raw key once — never stored in plain text
    res.json({ apiKey: key, message: 'Save this key — it will not be shown again' });
  },

  async getUsage(req: AuthRequest, res: Response): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { requestsUsed: true, requestsLimit: true, plan: true },
    });

    const usageByFeature = await prisma.apiUsage.groupBy({
      by: ['feature'],
      where: { userId: req.user!.id },
      _count: { id: true },
      _sum: { totalTokens: true, costUsd: true },
    });

    res.json({ ...user, usageByFeature });
  },

  async exportData(req: AuthRequest, res: Response): Promise<void> {
    const [user, sessions, usage] = await Promise.all([
      prisma.user.findUnique({ where: { id: req.user!.id }, include: { preferences: true } }),
      prisma.session.findMany({ where: { userId: req.user!.id } }),
      prisma.apiUsage.findMany({ where: { userId: req.user!.id } }),
    ]);

    res.json({ user, sessions, usage, exportedAt: new Date().toISOString() });
  },

  async deleteAccount(req: AuthRequest, res: Response): Promise<void> {
    const { confirmation } = req.body;
    if (confirmation !== 'DELETE') {
      res.status(400).json({ error: 'confirmation_required', message: 'Type DELETE to confirm' });
      return;
    }

    // Anonymize instead of hard delete for data integrity
    await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        email: `deleted_${req.user!.id}@deleted.codexa`,
        name: 'Deleted User',
        isActive: false,
        avatarUrl: null,
        githubAccessToken: null,
        apiKey: null,
      },
    });

    res.json({ message: 'Account deleted' });
  },

  async getNotifications(req: AuthRequest, res: Response): Promise<void> {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json(notifications);
  },

  async markNotificationRead(req: AuthRequest, res: Response): Promise<void> {
    const id = req.params.id as string;
    await prisma.notification.updateMany({
      where: { id, userId: req.user!.id },
      data: { read: true },
    });
    res.json({ message: 'Marked as read' });
  },
};
