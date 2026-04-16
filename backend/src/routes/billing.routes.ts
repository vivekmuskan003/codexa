import { Router } from 'express';
import { billingController } from '../controllers/billing.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { webhookRateLimit } from '../middleware/rateLimit.middleware';

const router = Router();

// Razorpay webhook (no auth needed)
router.post('/webhook/razorpay', webhookRateLimit, billingController.handleWebhook);

// Protected routes
router.use(authMiddleware);
router.post('/order', billingController.createOrder);
router.post('/verify', billingController.verifyPayment);
router.get('/invoices', billingController.getInvoices);

export default router;
