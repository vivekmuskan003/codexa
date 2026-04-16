import Link from 'next/link';
import { Check, X } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Pricing' };

const comparison = [
  { feature: 'AI requests/month', free: '50', pro: 'Unlimited', team: 'Unlimited' },
  { feature: 'Code Review', free: true, pro: true, team: true },
  { feature: 'Doc Generator', free: true, pro: true, team: true },
  { feature: 'Error Explainer', free: true, pro: true, team: true },
  { feature: 'Test Writer', free: true, pro: true, team: true },
  { feature: 'SQL Builder', free: true, pro: true, team: true },
  { feature: 'Stack Migrator', free: false, pro: true, team: true },
  { feature: 'Security Scanner', free: false, pro: true, team: true },
  { feature: 'Session history', free: 'Last 30', pro: 'Unlimited', team: 'Unlimited' },
  { feature: 'API key access', free: false, pro: true, team: true },
  { feature: 'GitHub OAuth', free: false, pro: true, team: true },
  { feature: 'Team members', free: '1', pro: '1', team: 'Up to 10' },
  { feature: 'Shared prompts', free: false, pro: false, team: true },
  { feature: 'Team analytics', free: false, pro: false, team: true },
  { feature: 'Slack integration', free: false, pro: false, team: true },
  { feature: 'Support', free: 'Community', pro: 'Priority email', team: 'Dedicated Slack' },
];

const faqs = [
  { q: 'Can I try Pro for free?', a: 'Yes! Pro comes with a 14-day free trial. No credit card required to start.' },
  { q: 'What happens when I hit the free limit?', a: 'You\'ll see a friendly message and can upgrade to Pro for unlimited access.' },
  { q: 'Can I cancel anytime?', a: 'Absolutely. Cancel from your billing page and you\'ll retain access until the end of your billing period.' },
  { q: 'Is there a money-back guarantee?', a: 'Yes, we offer a 7-day money-back guarantee on all paid plans.' },
  { q: 'What AI models do you use?', a: 'We use Claude (Anthropic) as our primary model with Groq as an automatic fallback for reliability.' },
  { q: 'Do you store my code?', a: 'Sessions are stored to your history (which you can delete anytime). We never use your code to train AI models.' },
  { q: 'Can I use Codexa via API?', a: 'Yes! Pro and Team plans include API key access for programmatic use.' },
  { q: 'How does team billing work?', a: 'Team plan is $49/month for up to 10 members. Additional members are $5/month each.' },
  { q: 'What payment methods do you accept?', a: 'All major credit cards via Stripe. We\'re in test mode — use card 4242 4242 4242 4242.' },
  { q: 'Is there an annual discount?', a: 'Yes! Annual billing saves you 2 months (equivalent to ~17% off).' },
];

function Cell({ value }: { value: boolean | string }) {
  if (typeof value === 'boolean') {
    return value ? <Check size={16} className="text-success mx-auto" /> : <X size={16} className="text-border mx-auto" />;
  }
  return <span className="text-sm text-text-secondary">{value}</span>;
}

export default function PricingPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-20">
      <div className="text-center mb-16">
        <h1 className="text-4xl font-bold mb-4">Simple, transparent pricing</h1>
        <p className="text-text-secondary text-lg">Start free. Upgrade when you need more.</p>
      </div>

      {/* Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
        {[
          { name: 'Free', price: 0, cta: 'Get started free', href: '/signup', features: ['50 AI requests/month', '5 core features', 'Community support'] },
          { name: 'Pro', price: 19, cta: 'Start 14-day trial', href: '/signup', popular: true, trial: true, features: ['Unlimited requests', 'All 8 features', 'API access', 'Priority support'] },
          { name: 'Team', price: 49, cta: 'Start team trial', href: '/signup', features: ['Everything in Pro', 'Up to 10 members', 'Team analytics', 'Dedicated support'] },
        ].map((p) => (
          <div key={p.name} className={`glass-card p-6 ${p.popular ? 'border-primary/50 relative' : ''}`}>
            {p.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-semibold px-3 py-1 rounded-full">Most popular</div>}
            <h3 className="font-bold text-xl mb-2">{p.name}</h3>
            <div className="mb-4">
              <span className="text-4xl font-bold">${p.price}</span>
              <span className="text-text-secondary">/month</span>
              {p.trial && <p className="text-xs text-success mt-1">14-day free trial</p>}
            </div>
            <ul className="space-y-2 mb-6">
              {p.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-text-secondary">
                  <Check size={12} className="text-success shrink-0" /> {f}
                </li>
              ))}
            </ul>
            <Link href={p.href} className={p.popular ? 'btn-primary w-full text-center block' : 'btn-secondary w-full text-center block'}>
              {p.cta}
            </Link>
          </div>
        ))}
      </div>

      {/* Comparison table */}
      <div className="glass-card overflow-hidden mb-16">
        <div className="grid grid-cols-4 gap-0 border-b border-border">
          <div className="p-4 font-semibold">Feature</div>
          {['Free', 'Pro', 'Team'].map((p) => <div key={p} className="p-4 font-semibold text-center">{p}</div>)}
        </div>
        {comparison.map((row) => (
          <div key={row.feature} className="grid grid-cols-4 gap-0 border-b border-border last:border-0 hover:bg-border/10">
            <div className="p-3 text-sm text-text-secondary">{row.feature}</div>
            <div className="p-3 text-center"><Cell value={row.free} /></div>
            <div className="p-3 text-center"><Cell value={row.pro} /></div>
            <div className="p-3 text-center"><Cell value={row.team} /></div>
          </div>
        ))}
      </div>

      {/* FAQ */}
      <div className="max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold text-center mb-8">Frequently asked questions</h2>
        <div className="space-y-4">
          {faqs.map((faq) => (
            <div key={faq.q} className="glass-card p-5">
              <h3 className="font-semibold mb-2">{faq.q}</h3>
              <p className="text-text-secondary text-sm">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="text-center mt-12 p-6 glass-card">
        <p className="font-semibold mb-1">7-day money-back guarantee</p>
        <p className="text-text-secondary text-sm">Not happy? Get a full refund within 7 days, no questions asked.</p>
      </div>
    </div>
  );
}
