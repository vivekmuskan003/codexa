'use client';
import { useQuery } from '@tanstack/react-query';
import { Users, CreditCard, TrendingUp, DollarSign, Activity, Zap } from 'lucide-react';
import adminApi from '@/lib/adminApi';
import { formatCost, formatDate } from '@/lib/utils';
import { AdminGuard } from '@/components/admin/AdminGuard';
import Link from 'next/link';

export default function AdminDashboardPage() {
  return <AdminGuard><DashboardContent /></AdminGuard>;
}

function DashboardContent() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminApi.get('/api/admin/dashboard').then((r) => r.data),
    retry: 1,
  });

  const metrics = [
    { label: 'Total Users',      value: data?.totalUsers ?? 0,            icon: Users,      color: '#6366F1', bg: 'rgba(99,102,241,0.1)',  href: '/adminsetup/users' },
    { label: 'Pro Subscribers',  value: data?.proSubs ?? 0,               icon: CreditCard, color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)', href: '/adminsetup/subscriptions' },
    { label: 'Team Subscribers', value: data?.teamSubs ?? 0,              icon: TrendingUp, color: '#06B6D4', bg: 'rgba(6,182,212,0.1)',  href: '/adminsetup/subscriptions' },
    { label: 'Total Sessions',   value: data?.totalSessions ?? 0,         icon: Activity,   color: '#10B981', bg: 'rgba(16,185,129,0.1)', href: '/adminsetup/ai-usage' },
    { label: 'AI Cost (Total)',  value: formatCost(data?.totalCost ?? 0), icon: DollarSign, color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', href: '/adminsetup/ai-usage' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Dashboard</h1>
        <p className="text-[#94A3B8] text-sm mt-0.5">Overview of your Codexa platform</p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Link key={m.label} href={m.href}
              className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-4 hover:border-[#2D2D4E] transition-all group">
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: m.bg }}>
                  <Icon size={15} style={{ color: m.color }} />
                </div>
                <span className="text-[10px] text-[#94A3B8] group-hover:text-indigo-400 transition-colors">View →</span>
              </div>
              <p className="text-2xl font-bold text-white">{isLoading ? '—' : m.value}</p>
              <p className="text-xs text-[#94A3B8] mt-0.5">{m.label}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Signups */}
        <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-[#1E1E3A]">
            <h2 className="font-semibold text-white text-sm">Recent Signups</h2>
            <Link href="/adminsetup/users" className="text-xs text-indigo-400 hover:underline">View all →</Link>
          </div>
          {!data?.recentSignups?.length ? (
            <div className="p-8 text-center text-[#94A3B8] text-sm">No signups yet</div>
          ) : (
            <div className="divide-y divide-[#1E1E3A]">
              {data.recentSignups.map((u: { id: string; name: string | null; email: string; plan: string; createdAt: string }) => (
                <div key={u.id} className="flex items-center gap-3 px-4 py-3 hover:bg-[#1A1A2E] transition-colors">
                  <div className="w-7 h-7 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-xs shrink-0">
                    {(u.name || u.email)[0].toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-medium truncate">{u.name || 'No name'}</p>
                    <p className="text-xs text-[#94A3B8] truncate">{u.email}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                      u.plan === 'PRO' ? 'bg-indigo-500/20 text-indigo-400' :
                      u.plan === 'TEAM' ? 'bg-purple-500/20 text-purple-400' :
                      'bg-[#2D2D4E] text-[#94A3B8]'
                    }`}>{u.plan}</span>
                    <p className="text-[10px] text-[#94A3B8] mt-0.5">{formatDate(u.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-5">
          <h2 className="font-semibold text-white text-sm mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Manage Users',      href: '/adminsetup/users',         icon: Users,      color: '#6366F1' },
              { label: 'View AI Usage',     href: '/adminsetup/ai-usage',      icon: Zap,        color: '#F59E0B' },
              { label: 'Subscriptions',     href: '/adminsetup/subscriptions', icon: CreditCard, color: '#10B981' },
              { label: 'Announcements',     href: '/adminsetup/announcements', icon: Activity,   color: '#8B5CF6' },
              { label: 'Feedback',          href: '/adminsetup/feedback',      icon: TrendingUp, color: '#06B6D4' },
              { label: 'Site Settings',     href: '/adminsetup/settings',      icon: DollarSign, color: '#F97316' },
            ].map((a) => {
              const Icon = a.icon;
              return (
                <Link key={a.label} href={a.href}
                  className="flex items-center gap-2.5 p-3 bg-[#1A1A2E] border border-[#2D2D4E] rounded-lg hover:border-indigo-500/40 transition-all group">
                  <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
                    style={{ background: `${a.color}18` }}>
                    <Icon size={13} style={{ color: a.color }} />
                  </div>
                  <span className="text-xs text-[#94A3B8] group-hover:text-white transition-colors">{a.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
