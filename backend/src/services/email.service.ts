import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { logger } from '../utils/logger';

// ── Nodemailer (Gmail SMTP) ───────────────────────────────────
// Works with any Gmail account. Sends to ANY address.
// Setup: enable 2FA on Gmail → generate App Password at
// https://myaccount.google.com/apppasswords
// Then set GMAIL_USER and GMAIL_APP_PASSWORD in .env
function createGmailTransport() {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return null;
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

// ── Resend (fallback) ─────────────────────────────────────────
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const FROM_NAME = process.env.EMAIL_FROM_NAME || 'Codexa';
const FROM_EMAIL = process.env.GMAIL_USER || process.env.EMAIL_FROM || 'onboarding@resend.dev';
const FROM = `${FROM_NAME} <${FROM_EMAIL}>`;

// ── Send function ─────────────────────────────────────────────
async function send(to: string, subject: string, html: string): Promise<void> {
  const gmailTransport = createGmailTransport();

  // Try Gmail SMTP first (sends to any address)
  if (gmailTransport) {
    try {
      const info = await gmailTransport.sendMail({ from: FROM, to, subject, html });
      logger.info(`[Email/Gmail] Sent "${subject}" to ${to} — ${info.messageId}`);
      return;
    } catch (err) {
      logger.error('[Email/Gmail] Failed, trying Resend fallback:', err);
    }
  }

  // Fallback: Resend
  if (resend) {
    const { data, error } = await resend.emails.send({
      from: `${FROM_NAME} <onboarding@resend.dev>`,
      to,
      subject,
      html,
    });
    if (error) {
      logger.error(`[Email/Resend] Failed to send "${subject}" to ${to}:`, error);
      throw new Error(error.message);
    }
    logger.info(`[Email/Resend] Sent "${subject}" to ${to} — id: ${data?.id}`);
    return;
  }

  logger.warn(`[Email] No provider configured — skipping email to ${to} (${subject})`);
}

// ── HTML template ─────────────────────────────────────────────
function baseTemplate(content: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{font-family:Inter,sans-serif;background:#0F0F1A;color:#F8FAFC;margin:0;padding:20px}
    .card{background:#1A1A2E;border-radius:12px;padding:32px;max-width:560px;margin:0 auto;border:1px solid #2D2D4E}
    .logo{color:#6366F1;font-size:24px;font-weight:700;margin-bottom:24px}
    .btn{display:inline-block;background:#6366F1;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;margin:16px 0}
    .footer{color:#94A3B8;font-size:12px;margin-top:24px;text-align:center}
    h1{font-size:22px;margin:0 0 16px}p{color:#CBD5E1;line-height:1.6}
  </style></head><body><div class="card">
    <div class="logo">⚡ Codexa</div>${content}
    <div class="footer">© 2025 Codexa</div>
  </div></body></html>`;
}

// ── Email methods ─────────────────────────────────────────────
export const emailService = {
  async sendWelcome(to: string, name: string): Promise<void> {
    await send(to, `Welcome to Codexa, ${name}!`, baseTemplate(
      `<h1>Welcome aboard, ${name}!</h1>
       <p>You now have access to 8 AI-powered developer tools in one workspace.</p>
       <a href="${process.env.APP_URL}/dashboard" class="btn">Get started →</a>`
    ));
  },

  async sendVerifyEmail(to: string, token: string): Promise<void> {
    const url = `${process.env.APP_URL}/verify-email?token=${token}`;
    await send(to, 'Verify your Codexa email address', baseTemplate(
      `<h1>Verify your email</h1>
       <p>Click the button below to verify your email address. This link expires in 24 hours.</p>
       <a href="${url}" class="btn">Verify email →</a>
       <p style="font-size:12px;color:#94A3B8">If you didn't create a Codexa account, ignore this email.</p>`
    ));
  },

  async sendResetPassword(to: string, token: string): Promise<void> {
    const url = `${process.env.APP_URL}/reset-password?token=${token}`;
    await send(to, 'Reset your Codexa password', baseTemplate(
      `<h1>Reset your password</h1>
       <p>Click the button below to reset your password. This link expires in 1 hour.</p>
       <a href="${url}" class="btn">Reset password →</a>
       <p style="font-size:12px;color:#94A3B8">If you didn't request this, ignore this email.</p>`
    ));
  },

  async sendPasswordChanged(to: string): Promise<void> {
    await send(to, 'Your password was changed', baseTemplate(
      `<h1>Password changed</h1>
       <p>Your Codexa password was successfully changed.</p>
       <p>If you didn't make this change, contact us immediately.</p>`
    ));
  },

  async sendSubscriptionStarted(to: string, name: string, plan: string): Promise<void> {
    await send(to, `You're now on Codexa ${plan}!`, baseTemplate(
      `<h1>Welcome to ${plan}!</h1>
       <p>Hi ${name}, your ${plan} subscription is now active.</p>
       <a href="${process.env.APP_URL}/dashboard" class="btn">Explore features →</a>`
    ));
  },

  async sendTrialEnding(to: string, name: string, daysLeft: number): Promise<void> {
    await send(to, `Your free trial ends in ${daysLeft} days`, baseTemplate(
      `<h1>Trial ending soon</h1>
       <p>Hi ${name}, your Codexa Pro trial ends in ${daysLeft} days.</p>
       <a href="${process.env.APP_URL}/billing" class="btn">Upgrade now →</a>`
    ));
  },

  async sendPaymentFailed(to: string, name: string): Promise<void> {
    await send(to, 'Action required: Payment failed for Codexa', baseTemplate(
      `<h1>Payment failed</h1>
       <p>Hi ${name}, we couldn't process your payment. Please update your payment method.</p>
       <a href="${process.env.APP_URL}/billing" class="btn">Update payment →</a>`
    ));
  },

  async sendPaymentReceipt(to: string, name: string, amount: string): Promise<void> {
    await send(to, `Your Codexa receipt for ${amount}`, baseTemplate(
      `<h1>Payment received</h1>
       <p>Hi ${name}, we received your payment of ${amount}. Thank you!</p>
       <a href="${process.env.APP_URL}/billing" class="btn">View invoices →</a>`
    ));
  },

  async sendSubscriptionCancelled(to: string, name: string): Promise<void> {
    await send(to, 'Your Codexa subscription has been cancelled', baseTemplate(
      `<h1>Subscription cancelled</h1>
       <p>Hi ${name}, your subscription has been cancelled.</p>
       <a href="${process.env.APP_URL}/billing" class="btn">Reactivate →</a>`
    ));
  },

  async sendTeamInvite(to: string, inviterName: string, teamName: string, token: string): Promise<void> {
    const url = `${process.env.APP_URL}/team/join?token=${token}`;
    await send(to, `${inviterName} invited you to join ${teamName} on Codexa`, baseTemplate(
      `<h1>You're invited!</h1>
       <p>${inviterName} has invited you to join <strong>${teamName}</strong> on Codexa.</p>
       <a href="${url}" class="btn">Accept invitation →</a>
       <p style="font-size:12px;color:#94A3B8">This invitation expires in 72 hours.</p>`
    ));
  },

  async sendFeedbackReceived(to: string, name: string): Promise<void> {
    await send(to, `Thanks for your feedback, ${name}`, baseTemplate(
      `<h1>Feedback received</h1>
       <p>Hi ${name}, thanks for reaching out! We'll respond within 48 hours.</p>`
    ));
  },

  async sendAdminReply(to: string, originalMessage: string, reply: string): Promise<void> {
    await send(to, 'Response to your Codexa feedback', baseTemplate(
      `<h1>We replied to your feedback</h1>
       <p><strong>Your message:</strong></p>
       <p style="background:#0F0F1A;padding:12px;border-radius:8px">${originalMessage}</p>
       <p><strong>Our response:</strong></p>
       <p>${reply}</p>`
    ));
  },
};
