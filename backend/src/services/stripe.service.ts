import Stripe from 'stripe';
import { logger } from '../utils/logger';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2025-02-24.acacia',
});

export const stripeService = {
  async createCustomer(email: string, name: string, userId: string): Promise<string> {
    const customer = await stripe.customers.create({
      email,
      name,
      metadata: { userId },
    });
    return customer.id;
  },

  async createCheckoutSession(
    customerId: string,
    priceId: string,
    successUrl: string,
    cancelUrl: string,
    trialDays?: number
  ): Promise<string> {
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: 'subscription',
      success_url: successUrl,
      cancel_url: cancelUrl,
      subscription_data: trialDays ? { trial_period_days: trialDays } : undefined,
    });
    return session.url || '';
  },

  async createPortalSession(customerId: string, returnUrl: string): Promise<string> {
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return session.url;
  },

  async cancelSubscription(subscriptionId: string): Promise<void> {
    await stripe.subscriptions.cancel(subscriptionId);
  },

  async getSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    return stripe.subscriptions.retrieve(subscriptionId);
  },

  async getInvoices(customerId: string, limit = 10): Promise<Stripe.Invoice[]> {
    const invoices = await stripe.invoices.list({ customer: customerId, limit });
    return invoices.data;
  },

  async applyDiscount(subscriptionId: string, couponId: string): Promise<void> {
    await stripe.subscriptions.update(subscriptionId, { coupon: couponId });
  },

  async issueRefund(paymentIntentId: string, amount?: number): Promise<void> {
    await stripe.refunds.create({
      payment_intent: paymentIntentId,
      amount,
    });
  },

  async extendTrial(subscriptionId: string, trialEnd: number): Promise<void> {
    await stripe.subscriptions.update(subscriptionId, { trial_end: trialEnd });
  },

  constructWebhookEvent(payload: Buffer, signature: string): Stripe.Event {
    const secret = process.env.STRIPE_WEBHOOK_SECRET || '';
    return stripe.webhooks.constructEvent(payload, signature, secret);
  },

  getPlanFromPriceId(priceId: string): string {
    if (priceId === process.env.STRIPE_PRO_PRICE_ID) return 'PRO';
    if (priceId === process.env.STRIPE_TEAM_PRICE_ID) return 'TEAM';
    return 'FREE';
  },
};

logger.info('Stripe service initialized');
