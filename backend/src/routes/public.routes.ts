import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { z } from 'zod';
import { unauthRateLimit } from '../middleware/rateLimit.middleware';

const router = Router();

// Real user count + public stats
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    const [userCount, sessionCount] = await Promise.all([
      prisma.user.count({ where: { isActive: true } }),
      prisma.session.count(),
    ]);
    res.json({ userCount, sessionCount });
  } catch {
    res.json({ userCount: 0, sessionCount: 0 });
  }
});

// Submit a public review
const reviewSchema = z.object({
  name: z.string().min(2).max(80),
  role: z.string().min(2).max(80),
  quote: z.string().min(20).max(500),
  rating: z.number().min(1).max(5),
});

router.post('/reviews', unauthRateLimit, async (req: Request, res: Response) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'validation', message: parsed.error.errors[0].message });
    return;
  }
  // Store as a feedback entry tagged as a review
  await prisma.feedback.create({
    data: {
      message: parsed.data.quote,
      type: 'GENERAL',
      email: undefined,
      adminNotes: JSON.stringify({ name: parsed.data.name, role: parsed.data.role, rating: parsed.data.rating, isReview: true }),
    },
  });
  res.status(201).json({ message: 'Review submitted! Thank you.' });
});

// Get approved public reviews (admin marks them resolved to approve)
router.get('/reviews', async (_req: Request, res: Response) => {
  const reviews = await prisma.feedback.findMany({
    where: { type: 'GENERAL', status: 'RESOLVED' },
    orderBy: { createdAt: 'desc' },
    take: 12,
  });

  const parsed = reviews
    .map((r) => {
      try {
        const meta = JSON.parse(r.adminNotes || '{}');
        if (!meta.isReview) return null;
        return { id: r.id, name: meta.name, role: meta.role, quote: r.message, rating: meta.rating, createdAt: r.createdAt };
      } catch { return null; }
    })
    .filter(Boolean);

  res.json(parsed);
});

export default router;
