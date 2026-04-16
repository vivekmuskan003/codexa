import { Router } from 'express';
import { adminController } from '../controllers/admin.controller';
import { adminMiddleware } from '../middleware/admin.middleware';
import { adminRateLimit, authRateLimit } from '../middleware/rateLimit.middleware';

const router = Router();

// Public admin routes (login/logout)
router.post('/login', authRateLimit, adminController.login);
router.post('/logout', adminMiddleware, adminController.logout);
router.post('/extend-session', adminMiddleware, adminController.extendSession);

// Protected admin routes
router.use(adminMiddleware);
router.use(adminRateLimit);

router.get('/dashboard', adminController.getDashboard);
router.get('/me', (req, res) => res.json({ ok: true }));
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUser);
router.patch('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);
router.patch('/users/:id/plan', adminController.upgradePlan);
router.post('/users/:id/email', adminController.sendUserEmail);
router.post('/users/:id/discount', adminController.applyDiscount);
router.post('/users/:id/refund', adminController.issueRefund);
router.get('/ai-usage', adminController.getAiUsage);
router.get('/payments', adminController.getPayments);
router.get('/feedback', adminController.getFeedback);
router.patch('/feedback/:id', adminController.replyFeedback);
router.get('/settings', adminController.getSiteSettings);
router.patch('/settings', adminController.updateSiteSettings);
router.get('/announcements', adminController.getAnnouncements);
router.post('/announcements', adminController.createAnnouncement);
router.patch('/announcements/:id', adminController.updateAnnouncement);
router.delete('/announcements/:id', adminController.deleteAnnouncement);
router.get('/logs', adminController.getLogs);
router.get('/subscriptions', adminController.getSubscriptions);

export default router;
