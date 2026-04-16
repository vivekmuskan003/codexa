'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Code2, FileText, Bug, ArrowLeftRight, TestTube, Database, Shield, Users, Lock, ArrowRight, Clock } from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { UsageMeter } from '@/components/shared/UsageMeter';
import api from '@/lib/axios';
import { formatRelativeTime, FEATURE_LABELS } from '@/lib/utils';

const features = [
  { key: 'CODE_REVIEW', label: 'Code Review', desc: 'AI-powered code analysis', href: '/code-review', icon: Code2, color: 'text-blue-400', plan: null },
  { key: 'DOC_GENERATOR', label: 'Doc Generator', desc: 'Auto-generate documentation', href: '/doc-generator', icon: FileText, color: 'text-green-400', plan: null },
  { key: 'ERROR_EXPLAINER', label: 'Error Explainer', desc: 'Debug errors instantly', href: '/error-explainer', icon: Bug, color: 'text-red-400', plan: null },
  { key: 'STACK_MIGRATOR', label: 'Stack Migrator', desc: 'Migrate between frameworks', href: '/stack-migrator', icon: ArrowLeftRight, color: 'text-yellow-400', plan: 'PRO' },
  { key: 'TEST_WRITER', label: 'Test Writer', desc: 'Generate test suites', href: '/test-writer', icon: TestTube, color: 'text-purple-400', plan: null },
  { key: 'SQL_BUILDER', label: 'SQL Builder', desc: 'Natural language to SQL', href: '/sql-builder', icon: Database, color: 'text-cyan-400', plan: null },
  { key: 'SECURITY_SCANNER', label: 'Security Scanner', desc: 'Find vulnerabilities', href: '/security-scanner', icon: Shield, color: 'text-orange-400', plan: 'PRO' },
  { key: 'TEAM_WORKSPACE', label: 'Team Workspace', desc: 'Collaborate with your team', href: '/team', icon: Users, color: 'text-pink-400', plan: 'TEAM' },
];

export default function DashboardPage() {
  const { user } = useUserStore();

  const { data: sessions } = useQuery({
    queryKey: ['recent-sessions'],
    queryFn: () => api.get('/api/user/sessions?limit=5').then((r) => r.data),
  });

  const canAccess = (plan: string | null) => {
    if (!plan) return true;
    if (plan === 'PRO') return user?.plan === 'PRO' || user?.plan === 'TEAM';
    if (plan === 'TEAM') return user?.plan === 'TEAM';
    return false;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Welcome back, {user?.name?.split(' ')[0] || 'there'} 👋</h1>
        <p className="text-text-secondary mt-1">Here&apos;s your workspace overview</p>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Requests Used', value: `${user?.requestsUsed || 0} / ${user?.plan !== 'FREE' ? '∞' : user?.requestsLimit}`, sub: 'this month' },
          { label: 'Plan', value: user?.plan || 'FREE', sub: 'current plan' },
          { label: 'Features', value: '8', sub: 'AI tools available' },
          { label: 'Status', value: 'Active', sub: 'account status' },
        ].map((card) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="metric-card">
            <p className="text-xs font-medium uppercase tracking-wide mb-2" style={{ color: 'var(--text-3)' }}>{card.label}</p>
            <p className="text-2xl font-bold" style={{ color: 'var(--text-1)' }}>{card.value}</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>{card.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Feature grid */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Quick Launch</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {features.map((feature, i) => {
            const Icon = feature.icon;
            const accessible = canAccess(feature.plan);
            return (
              <motion.div
                key={feature.key}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  href={accessible ? feature.href : '/billing'}
                  className={`glass-card p-4 block hover:border-primary/50 transition-all group relative ${!accessible ? 'opacity-60' : ''}`}
                >
                  {!accessible && (
                    <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-xl">
                      <Lock size={20} className="text-text-secondary" />
                    </div>
                  )}
                  <Icon size={24} className={`${feature.color} mb-3`} />
                  <p className="font-semibold text-sm">{feature.label}</p>
                  <p className="text-text-secondary text-xs mt-0.5">{feature.desc}</p>
                  {feature.plan && (
                    <span className="inline-block mt-2 text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">
                      {feature.plan}
                    </span>
                  )}
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Recent sessions + usage */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Recent Sessions</h2>
            <Link href="/history" className="text-primary text-sm hover:underline flex items-center gap-1">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="space-y-2">
            {sessions?.sessions?.length ? sessions.sessions.map((s: { id: string; feature: string; title: string; language: string; createdAt: string }) => (
              <Link key={s.id} href={`/history/${s.id}`} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-border/50 transition-colors group">
                <span className="text-lg">{s.feature === 'CODE_REVIEW' ? '🔍' : s.feature === 'SQL_BUILDER' ? '🗄️' : s.feature === 'ERROR_EXPLAINER' ? '🐛' : '⚡'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{s.title}</p>
                  <p className="text-xs text-text-secondary">{FEATURE_LABELS[s.feature]} · {s.language}</p>
                </div>
                <span className="text-xs text-text-secondary flex items-center gap-1">
                  <Clock size={11} />
                  {formatRelativeTime(s.createdAt)}
                </span>
              </Link>
            )) : (
              <p className="text-text-secondary text-sm text-center py-8">No sessions yet. Try a feature above!</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 glass-card p-5">
          <h2 className="font-semibold mb-4">Usage</h2>
          <UsageMeter used={user?.requestsUsed || 0} limit={user?.requestsLimit || 50} plan={user?.plan || 'FREE'} />
          {user?.plan === 'FREE' && (
            <div className="mt-4 p-3 rounded-lg bg-primary/10 border border-primary/20">
              <p className="text-sm font-medium text-primary mb-1">Upgrade to Pro</p>
              <p className="text-xs text-text-secondary mb-3">Unlimited requests + all 8 features</p>
              <Link href="/billing" className="btn-primary text-xs px-3 py-1.5 inline-block">
                Upgrade — $19/mo
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
