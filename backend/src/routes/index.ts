import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import billingRoutes from './billing.routes';
import teamRoutes from './team.routes';
import adminRoutes from './admin.routes';
import aiRoutes from './ai/index';
import publicRoutes from './public.routes';

import agentRoutes from './agents.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/user', userRoutes);
router.use('/billing', billingRoutes);
router.use('/team', teamRoutes);
router.use('/admin', adminRoutes);
router.use('/ai', aiRoutes);
router.use('/public', publicRoutes);
router.use('/agents', agentRoutes);

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;
