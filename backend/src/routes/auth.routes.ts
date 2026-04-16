import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { authRateLimit, signupRateLimit } from '../middleware/rateLimit.middleware';

const router = Router();

router.post('/signup', signupRateLimit, authController.signup);
router.post('/login', authRateLimit, authController.login);
router.post('/refresh', authController.refresh);
router.delete('/logout', authController.logout);
router.get('/verify-email', authController.verifyEmail);

// Dev-only: activate account without email verification
if (process.env.NODE_ENV === 'development') {
  router.post('/dev-activate', async (req, res) => {
    const { email } = req.body;
    if (!email) { res.status(400).json({ error: 'email required' }); return; }
    const { prisma } = await import('../lib/prisma');
    const user = await prisma.user.update({ where: { email }, data: { isActive: true } });
    res.json({ message: `Activated ${user.email}` });
  });
}
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);
router.get('/me', authMiddleware, authController.me);

export default router;
