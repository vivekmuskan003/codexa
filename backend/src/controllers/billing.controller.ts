import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { prisma } from '../lib/prisma';
import { razorpayService } from '../services/razorpay.service';
import { emailService } from '../services/email.service';
import { logger } from '../utils/logger';

export const billingController = {
  async createOrder(req: AuthRequest, res: Response): Promise<void> {
    const { plan } = req.body;
    if (!['PRO', 'TEAM'].includes(plan)) {
      res.status(400).json({ error: 'invalid_plan', message: 'Invalid plan' });
      return;
    }
    try {
      const order = await razorpayService.createOrder(plan as 'PRO' | 'TEAM');
      await prisma.payment.create({
        data: { userId: req.user!.id, razorpayOrderId: order.orderId, plan, amountINR: order.amount, status: 'created' },
      });
      res.json({ ...order, plan });
    } catch (err) {
      logger.error('Razorpay order creation failed:', err);
      res.status(500).json({ error: 'payment_error', message: 'Failed to create payment order. Check Razorpay keys.' });
    }
  },

  async verifyPayment(req: AuthRequest, res: Response): Promise<void> {
    const { orderId, paymentId, signature, plan } = req.body;
    const userId = req.user!.id;

    if (!orderId || !paymentId || !signature || !plan) {
      res.status(400).json({ error: 'missing_fields', message: 'Missing payment details' });
      return;
    }

    const isValid = razorpayService.verifyPayment(orderId, paymentId, signature);
    if (!isValid) {
      await prisma.payment.updateMany({ where: { razorpayOrderId: orderId }, data: { status: 'failed' } });
      res.status(400).json({ error: 'invalid_signature', message: 'Payment verification failed' });
      return;
    }

    await prisma.payment.updateMany({
      where: { razorpayOrderId: orderId },
      data: { razorpayPaymentId: paymentId, status: 'paid' },
    });

    const user = await prisma.user.update({
      where: { id: userId },
      data: { plan: plan as 'PRO' | 'TEAM', requestsLimit: 999999, subscriptionStatus: 'active', stripeSubscriptionId: paymentId },
    });

    await emailService.sendSubscriptionStarted(user.email, user.name || '', plan).catch(() => {});
    res.json({ success: true, plan, message: `Successfully upgraded to ${plan}!` });
  },

  async getInvoices(req: AuthRequest, res: Response): Promise<void> {
    const payments = await prisma.payment.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ payments });
  },

  async handleWebhook(req: Request, res: Response): Promise<void> {
    const signature = req.headers['x-razorpay-signature'] as string;
    if (signature && !razorpayService.verifyWebhook(JSON.stringify(req.body), signature)) {
      res.status(400).json({ error: 'invalid_signature' });
      return;
    }
    logger.info(`Razorpay webhook: ${req.body?.event}`);
    res.json({ received: true });
  },
};
