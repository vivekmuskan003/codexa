'use client';
import { useState } from 'react';
import { Check, Zap, Users, Loader2, IndianRupee } from 'lucide-react';
import toast from 'react-hot-toast';
import { useUserStore } from '@/store/userStore';
import api from '@/lib/axios';
import { cn } from '@/lib/utils';

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => void;
  prefill?: { name?: string; email?: string };
  theme?: { color?: string };
  modal?: { ondismiss?: () => void };
}

interface RazorpayInstance {
  open(): void;
}

const plans = [
  {
    key: 'FREE',
    name: 'Free',
    priceINR: 0,
    priceUSD: 0,
    features: ['50 AI requests/month', 'Code Review', 'Error Explainer', 'SQL Builder', 'Doc Generator', 'Test Writer', 'Last 30 sessions', 'Community support'],
    icon: Zap,
  },
  {
    key: 'PRO',
    name: 'Pro',
    priceINR: 1599,
    priceUSD: 19,
    features: ['Unlimited AI requests', 'All 8 features', 'Unlimited history', 'History export', 'GitHub OAuth', 'API key access', 'Priority support', 'No branding'],
    icon: Zap,
    popular: true,
    trial: '14-day free trial',
  },
  {
    key: 'TEAM',
    name: 'Team',
    priceINR: 3999,
    priceUSD: 49,
    features: ['Everything in Pro', 'Up to 10 members', 'Shared prompts library', 'Team analytics', 'Slack integration', 'Role-based access', 'CSV export', 'Dedicated support'],
    icon: Users,
  },
];

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function BillingPage() {
  const { user, updateUser } = useUserStore();
  const [loading, setLoading] = useState<string | null>(null);

  const handleUpgrade = async (plan: string) => {
    if (plan === user?.plan || plan === 'FREE') return;
    setLoading(plan);

    try {
      // Load Razorpay script
      const loaded = await loadRazorpay();
      if (!loaded) {
        toast.error('Failed to load payment gateway. Check your internet connection.');
        setLoading(null);
        return;
      }

      // Create order
      const { data } = await api.post('/api/billing/order', { plan });

      // Open Razorpay modal
      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'Codexa',
        description: `Codexa ${plan} Plan`,
        order_id: data.orderId,
        prefill: { name: user?.name || '', email: user?.email || '' },
        theme: { color: '#6366F1' },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/api/billing/verify', {
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              plan,
            });
            if (verifyRes.data.success) {
              updateUser({ plan: plan as 'PRO' | 'TEAM', requestsLimit: 999999 });
              toast.success(`🎉 Welcome to ${plan}! Your plan is now active.`);
            }
          } catch {
            toast.error('Payment verification failed. Contact support.');
          } finally {
            setLoading(null);
          }
        },
        modal: {
          ondismiss: () => setLoading(null),
        },
      });

      rzp.open();
    } catch (err) {
      toast.error('Failed to start checkout. Please try again.');
      setLoading(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="page-header">
        <h1 className="page-title">Billing</h1>
        <p className="page-sub">Manage your subscription</p>
      </div>

      {/* Current plan */}
      <div className="glass-card p-5 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--text-3)' }}>Current plan</p>
            <p className="text-2xl font-bold" style={{ color: 'var(--text-1)' }}>{user?.plan || 'Free'}</p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>
              {user?.plan === 'FREE'
                ? `${user.requestsUsed || 0} / ${user.requestsLimit || 50} requests used this month`
                : 'Unlimited requests'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <IndianRupee size={16} style={{ color: 'var(--text-3)' }} />
            <span className="text-sm" style={{ color: 'var(--text-2)' }}>Payments via Razorpay · UPI, Cards, NetBanking</span>
          </div>
        </div>
      </div>

      {/* Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const isCurrent = user?.plan === plan.key;
          const Icon = plan.icon;
          return (
            <div key={plan.key} className={cn('glass-card p-6 relative flex flex-col', plan.popular && 'ring-1 ring-indigo-500/50')}>
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-500 text-white text-xs font-semibold px-3 py-1 rounded-full">
                  Most popular
                </div>
              )}

              <div className="flex items-center gap-2 mb-4">
                <Icon size={18} style={{ color: 'var(--primary)' }} />
                <h3 className="font-bold text-lg" style={{ color: 'var(--text-1)' }}>{plan.name}</h3>
              </div>

              <div className="mb-1">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold" style={{ color: 'var(--text-1)' }}>
                    {plan.priceINR === 0 ? 'Free' : `₹${plan.priceINR}`}
                  </span>
                  {plan.priceINR > 0 && <span className="text-sm" style={{ color: 'var(--text-3)' }}>/month</span>}
                </div>
                {plan.priceINR > 0 && (
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>≈ ${plan.priceUSD} USD</p>
                )}
              </div>

              {plan.trial && (
                <p className="text-xs mb-3" style={{ color: 'var(--success)' }}>{plan.trial}</p>
              )}

              <ul className="space-y-2 mb-6 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check size={13} className="mt-0.5 shrink-0" style={{ color: 'var(--success)' }} />
                    <span style={{ color: 'var(--text-2)' }}>{f}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleUpgrade(plan.key)}
                disabled={isCurrent || loading === plan.key || plan.key === 'FREE'}
                className={cn(
                  'w-full py-2.5 rounded-lg font-medium text-sm transition-all flex items-center justify-center gap-2',
                  isCurrent || plan.key === 'FREE'
                    ? 'cursor-default'
                    : 'btn-primary'
                )}
                style={isCurrent || plan.key === 'FREE' ? { background: 'var(--border)', color: 'var(--text-3)' } : {}}
              >
                {loading === plan.key && <Loader2 size={14} className="animate-spin" />}
                {isCurrent ? 'Current plan' : plan.key === 'FREE' ? 'Free forever' : `Upgrade to ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      <p className="text-center text-xs mt-6" style={{ color: 'var(--text-3)' }}>
        Payments processed securely by Razorpay · Supports UPI, Credit/Debit Cards, NetBanking, Wallets
      </p>
    </div>
  );
}
