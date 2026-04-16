'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Code2, FileText, Bug, ArrowLeftRight, TestTube, Database, Shield, Users, ArrowRight, Check, Star, Send, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const features = [
  { icon: Code2,         name: 'Code Review',      desc: 'Severity-ranked findings with fix suggestions',  color: '#6366F1' },
  { icon: FileText,      name: 'Doc Generator',     desc: 'JSDoc, TSDoc, README — auto-generated',          color: '#10B981' },
  { icon: Bug,           name: 'Error Explainer',   desc: 'Plain English root cause + working fix',         color: '#EF4444' },
  { icon: ArrowLeftRight,name: 'Stack Migrator',    desc: 'Migrate between frameworks and languages',       color: '#F59E0B' },
  { icon: TestTube,      name: 'Test Writer',       desc: 'Complete test suites with edge cases',           color: '#8B5CF6' },
  { icon: Database,      name: 'SQL Builder',       desc: 'Natural language to optimized SQL',              color: '#06B6D4' },
  { icon: Shield,        name: 'Security Scanner',  desc: 'OWASP Top 10 vulnerability analysis',            color: '#F97316' },
  { icon: Users,         name: 'Team Workspace',    desc: 'Shared prompts, analytics, collaboration',       color: '#EC4899' },
];

interface Review {
  id: string;
  name: string;
  role: string;
  quote: string;
  rating: number;
}

interface Props {
  userCount: number;
  sessionCount: number;
  reviews: Review[];
}

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1,2,3,4,5].map((s) => (
        <button key={s} type="button"
          onClick={() => onChange?.(s)}
          onMouseEnter={() => onChange && setHovered(s)}
          onMouseLeave={() => onChange && setHovered(0)}
          className={onChange ? 'cursor-pointer' : 'cursor-default'}
          aria-label={`${s} star`}
        >
          <Star size={14} className={`transition-colors ${(hovered || value) >= s ? 'fill-amber-400 text-amber-400' : 'text-gray-400'}`} />
        </button>
      ))}
    </div>
  );
}

function ReviewForm() {
  const [form, setForm] = useState({ name: '', role: '', quote: '', rating: 5 });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.quote.length < 20) { toast.error('Please write at least 20 characters'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/public/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      setSubmitted(true);
      toast.success('Review submitted! It will appear after approval.');
    } catch {
      toast.error('Failed to submit. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="glass-card p-6 text-center">
        <div className="text-3xl mb-2">🎉</div>
        <p className="font-semibold" style={{ color: 'var(--text-1)' }}>Thanks for your review!</p>
        <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>It will appear here after approval.</p>
      </div>
    );
  }

  return (
    <div className="glass-card p-6">
      <h3 className="font-semibold mb-1" style={{ color: 'var(--text-1)' }}>Share your experience</h3>
      <p className="text-xs mb-4" style={{ color: 'var(--text-2)' }}>Used Codexa? Tell others what you think.</p>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="input-field text-sm" placeholder="Your name" required minLength={2} />
          <input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="input-field text-sm" placeholder="Your role (e.g. Frontend Dev)" required minLength={2} />
        </div>
        <textarea value={form.quote} onChange={(e) => setForm({ ...form, quote: e.target.value })}
          className="input-field text-sm h-20 resize-none" placeholder="What do you think about Codexa? (min 20 chars)" required minLength={20} />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: 'var(--text-2)' }}>Rating:</span>
            <StarRating value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} />
          </div>
          <button type="submit" disabled={loading} className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5">
            {loading ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
            Submit
          </button>
        </div>
      </form>
    </div>
  );
}

export function LandingClient({ userCount, sessionCount, reviews }: Props) {
  const displayCount = userCount > 0 ? `${userCount.toLocaleString()}+` : null;
  const displaySessions = sessionCount > 0 ? `${sessionCount.toLocaleString()}+` : null;

  return (
    <div style={{ background: 'var(--bg)' }}>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-20 sm:py-28 px-4">
        <div className="absolute inset-0 pointer-events-none" style={{
          background: 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(99,102,241,0.12), transparent)'
        }} />
        <div className="max-w-4xl mx-auto text-center relative">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-6 border"
            style={{ background: 'rgba(99,102,241,0.1)', borderColor: 'rgba(99,102,241,0.2)', color: 'var(--primary)' }}>
            AI-powered developer workspace
          </div>

          <h1 className="text-4xl sm:text-6xl font-bold mb-5 leading-tight tracking-tight" style={{ color: 'var(--text-1)' }}>
            Your AI co-worker for{' '}
            <span className="gradient-text">everything code.</span>
          </h1>

          <p className="text-base sm:text-lg max-w-2xl mx-auto mb-8" style={{ color: 'var(--text-2)' }}>
            Code review, docs, error fixing, test generation, SQL building, security scanning — all in one workspace. No more switching tabs.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-10">
            <Link href="/signup" className="btn-primary text-base px-7 py-2.5 flex items-center gap-2 w-full sm:w-auto justify-center">
              Start for free <ArrowRight size={16} />
            </Link>
            <Link href="/pricing" className="btn-secondary text-base px-7 py-2.5 w-full sm:w-auto justify-center">
              See pricing
            </Link>
          </div>

          {/* Real stats */}
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm" style={{ color: 'var(--text-2)' }}>
            {displayCount && (
              <div className="flex items-center gap-2">
                <div className="flex -space-x-1.5">
                  {['V','A','R','K'].map((l) => (
                    <div key={l} className="w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-bold"
                      style={{ background: 'var(--primary)', borderColor: 'var(--bg)', color: '#fff' }}>{l}</div>
                  ))}
                </div>
                <span><strong style={{ color: 'var(--text-1)' }}>{displayCount}</strong> developers signed up</span>
              </div>
            )}
            {displaySessions && (
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span><strong style={{ color: 'var(--text-1)' }}>{displaySessions}</strong> AI sessions run</span>
              </div>
            )}
            {!displayCount && !displaySessions && (
              <span style={{ color: 'var(--text-3)' }}>Be the first to sign up →</span>
            )}
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────── */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold mb-2" style={{ color: 'var(--text-1)' }}>8 tools. One workspace.</h2>
            <p className="text-sm" style={{ color: 'var(--text-2)' }}>Everything you need to ship better code, faster.</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <Link key={f.name} href="/signup"
                  className="glass-card p-4 group flex flex-col gap-2 hover:border-indigo-500/40 transition-all">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: `${f.color}18` }}>
                    <Icon size={18} style={{ color: f.color }} />
                  </div>
                  <div>
                    <p className="font-semibold text-sm" style={{ color: 'var(--text-1)' }}>{f.name}</p>
                    <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-2)' }}>{f.desc}</p>
                  </div>
                  <span className="text-xs mt-auto flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ color: 'var(--primary)' }}>
                    Try free <ArrowRight size={10} />
                  </span>
                </Link>
              );
            })}
          </div>
          <p className="text-center text-xs mt-5" style={{ color: 'var(--text-3)' }}>
            All features included in Pro · <Link href="/pricing" className="underline" style={{ color: 'var(--primary)' }}>See pricing</Link>
          </p>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────── */}
      <section className="py-16 px-4" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-10" style={{ color: 'var(--text-1)' }}>How it works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              { step: '1', title: 'Paste your code', desc: 'Drop in any code, error, or SQL question' },
              { step: '2', title: 'Choose your tool', desc: 'Pick from 8 AI-powered developer tools' },
              { step: '3', title: 'Get results instantly', desc: 'Streamed in real-time, no waiting' },
            ].map((item) => (
              <div key={item.step} className="flex flex-col items-center text-center">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold mb-3"
                  style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                  {item.step}
                </div>
                <h3 className="font-semibold mb-1" style={{ color: 'var(--text-1)' }}>{item.title}</h3>
                <p className="text-sm" style={{ color: 'var(--text-2)' }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Reviews ──────────────────────────────────────────── */}
      <section className="py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold mb-2" style={{ color: 'var(--text-1)' }}>What developers say</h2>
            <p className="text-sm" style={{ color: 'var(--text-2)' }}>Real reviews from real users — no fake quotes.</p>
          </div>

          {reviews.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {reviews.map((r) => (
                <div key={r.id} className="glass-card p-5 flex flex-col gap-3">
                  <StarRating value={r.rating} />
                  <p className="text-sm leading-relaxed flex-1" style={{ color: 'var(--text-2)' }}>
                    &ldquo;{r.quote}&rdquo;
                  </p>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-1)' }}>{r.name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-3)' }}>{r.role}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 mb-8">
              <p className="text-sm" style={{ color: 'var(--text-3)' }}>No reviews yet — be the first!</p>
            </div>
          )}

          {/* Review submission form */}
          <div className="max-w-lg mx-auto">
            <ReviewForm />
          </div>
        </div>
      </section>

      {/* ── Pricing preview ───────────────────────────────────── */}
      <section className="py-16 px-4" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-2" style={{ color: 'var(--text-1)' }}>Simple pricing</h2>
          <p className="text-sm mb-8" style={{ color: 'var(--text-2)' }}>Start free, upgrade when you need more</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            {[
              { name: 'Free', price: '$0', features: ['50 requests/month', '5 core features', 'Community support'] },
              { name: 'Pro', price: '$19', features: ['Unlimited requests', 'All 8 features', 'Priority support'], popular: true },
              { name: 'Team', price: '$49', features: ['Everything in Pro', 'Up to 10 members', 'Team analytics'] },
            ].map((p) => (
              <div key={p.name} className={`glass-card p-5 text-left ${p.popular ? 'ring-1 ring-indigo-500/50' : ''}`}>
                {p.popular && <div className="text-xs font-bold mb-2" style={{ color: 'var(--primary)' }}>Most popular</div>}
                <h3 className="font-bold text-lg" style={{ color: 'var(--text-1)' }}>{p.name}</h3>
                <p className="text-3xl font-bold my-2" style={{ color: 'var(--text-1)' }}>
                  {p.price}<span className="text-sm font-normal" style={{ color: 'var(--text-3)' }}>/mo</span>
                </p>
                <ul className="space-y-1.5 mt-3">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-2)' }}>
                      <Check size={12} style={{ color: 'var(--success)', flexShrink: 0 }} /> {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Link href="/pricing" className="text-sm underline" style={{ color: 'var(--primary)' }}>
            See full comparison →
          </Link>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section className="py-20 px-4 text-center">
        <div className="max-w-xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3" style={{ color: 'var(--text-1)' }}>
            Start building smarter today
          </h2>
          <p className="mb-7 text-sm" style={{ color: 'var(--text-2)' }}>
            Join developers who&apos;ve automated the boring parts.
          </p>
          <Link href="/signup" className="btn-primary text-base px-8 py-3 inline-flex items-center gap-2">
            Get started free <ArrowRight size={16} />
          </Link>
          <div className="flex flex-wrap items-center justify-center gap-4 mt-5 text-xs" style={{ color: 'var(--text-3)' }}>
            <span>✓ No credit card required</span>
            <span>✓ 14-day Pro trial</span>
            <span>✓ Cancel anytime</span>
          </div>
        </div>
      </section>
    </div>
  );
}
