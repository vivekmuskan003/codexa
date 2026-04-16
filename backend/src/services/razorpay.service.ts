import Razorpay from 'razorpay';
import crypto from 'crypto';
import { logger } from '../utils/logger';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || '',
  key_secret: process.env.RAZORPAY_KEY_SECRET || '',
});

export const razorpayService = {
  // Create a subscription order
  async createOrder(plan: 'PRO' | 'TEAM'): Promise<{ orderId: string; amount: number; currency: string; keyId: string }> {
    const amount = plan === 'PRO'
      ? parseInt(process.env.RAZORPAY_PRO_PRICE || '159900')
      : parseInt(process.env.RAZORPAY_TEAM_PRICE || '399900');

    const order = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt: `codexa_${plan.toLowerCase()}_${Date.now()}`,
      notes: { plan },
    });

    return {
      orderId: order.id,
      amount,
      currency: 'INR',
      keyId: process.env.RAZORPAY_KEY_ID || '',
    };
  },

  // Verify payment signature
  verifyPayment(orderId: string, paymentId: string, signature: string): boolean {
    const secret = process.env.RAZORPAY_KEY_SECRET || '';
    const body = `${orderId}|${paymentId}`;
    const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
    return expected === signature;
  },

  // Verify webhook signature
  verifyWebhook(body: string, signature: string): boolean {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
    return expected === signature;
  },
};

logger.info('Razorpay service initialized');
