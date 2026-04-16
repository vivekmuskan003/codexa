import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/profile', userController.getProfile);
router.patch('/profile', userController.updateProfile);
router.patch('/preferences', userController.updatePreferences);
router.post('/onboarding', userController.completeOnboarding);
router.get('/sessions', userController.getSessions);
router.get('/sessions/:id', userController.getSession);
router.delete('/sessions/:id', userController.deleteSession);
router.patch('/sessions/:id/rate', userController.rateSession);
router.post('/api-key', userController.generateApiKey);
router.get('/usage', userController.getUsage);
router.get('/export', userController.exportData);
router.delete('/account', userController.deleteAccount);
router.get('/notifications', userController.getNotifications);
router.patch('/notifications/:id/read', userController.markNotificationRead);

export default router;
