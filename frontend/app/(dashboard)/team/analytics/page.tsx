'use client';
import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Loader2, Lock, Download, TrendingUp, Users, DollarSign, Zap } from 'lucide-react';
import Link from 'next/link';
import { useUserStore } from '@/store/userStore';
import api from '@/lib/axios';

const FEATURE_LABELS: Record<string, string> = {
  CODE_REVIEW: 'Code Review', DOC_GENERATOR: 'Doc Generator', ERROR_EXPLAINER: 'Error Explainer',
  STACK_MIGRATOR: 'Stack Migrator', TEST_WRITER: 'Test Writer', SQL_BUILDER: 'SQL Builder',
  SECURITY_SCANNER: 'Security Scanner', TEAM_WORKSPACE: 'Team Workspace',
};

const PIE_COLORS = ['#6366f1', '#22c55e', '#ef4444', '#eab308', '#a855f7', '#06b6d4', '#f97316', '#ec4899'];
const TOOLTIP_STYLE = { contentStyle: { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }, labelStyle: { color: 'var(--text-1)' } };

interface UsageRecord { id: string; userId: string; feature: string; totalTokens?: number; createdAt: string; }
interface MemberInfo { id: string; name: string | null; email: string; }

export default function AnalyticsPage() {
  const { user } = useUserStore();
  const isTeam = user?.plan === 'TEAM';
  const [days, setDays] = useState(30);

  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ['team-analytics', days],
    queryFn: () => api.get(`/api/team/analytics?days=${days}`).then((r) => r.data),
    enabled: isTeam,
    retry: false,
  });

  const { data: team } = useQuery({
    queryKey: ['team'],
    queryFn: () => api.get('/api/team').then((r) => r.data),
    enabled: isTeam,
    retry: false,
  });

  const usage: UsageRecord[] = analyticsData?.usage ?? [];
  const members: MemberInfo[] = team?.members ?? [];

  const metrics = useMemo(() => {
    const totalRequests = usage.length;
    const totalTokens = usage.reduce((acc, u) => acc + (u.totalTokens ?? 0), 0);
    const totalCost = (totalTokens * 0.000002 * 83).toFixed(2);
    const avgPerMember = members.length ? (totalRequests / members.length).toFixed(1) : '0';
    const featureCounts: Record<string, number> = {};
    usage.forEach((u) => { featureCounts[u.feature] = (featureCounts[u.feature] ?? 0) + 1; });
    const topFeature = Object.entries(featureCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
    return { totalRequests, totalCost, avgPerMember, topFeature: FEATURE_LABELS[topFeature] ?? topFeature };
  }, [usage, members]);

  const memberBarData = useMemo(() => members.map((m) => ({
    name: m.name?.split(' ')[0] ?? m.email.split('@')[0],
    requests: usage.filter((u) => u.userId === m.id).length,
  })), [members, usage]);

  const dailyData = useMemo(() => {
    const map: Record<string, number> = {};
    usage.forEach((u) => { const day = u.createdAt.slice(0, 10); map[day] = (map[day] ?? 0) + 1; });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date: date.slice(5), count }));
  }, [usage]);

  const pieData = useMemo(() => {
    const map: Record<string, number> = {};
    usage.forEach((u) => { map[u.feature] = (map[u.feature] ?? 0) + 1; });
    return Object.entries(map).map(([feature, value]) => ({ name: FEATURE_LABELS[feature] ?? feature, value }));
  }, [usage]);

  const memberTable = useMemo(() => members.map((m) => {
    const mu = usage.filter((u) => u.userId === m.id);
    const fc: Record<string, number> = {};
    mu.forEach((u) => { fc[u.feature] = (fc[u.feature] ?? 0) + 1; });
    const topFeature = Object.entries(fc).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
    const tokens = mu.reduce((acc, u) => acc + (u.totalTokens ?? 0), 0);
    const lastActive = mu.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.createdAt;
    return { id: m.id, name: m.name ?? m.email, requests: mu.length, topFeature: FEATURE_LABELS[topFeature] ?? topFeature, cost: `₹${(tokens * 0.000002 * 83).toFixed(2)}`, lastActive: lastActive ? new Date(lastActive).toLocaleDateString() : '—' };
  }), [members, usage]);

  const exportCSV = () => {
    const rows = [['Name', 'Requests', 'Top Feature', 'Cost', 'Last Active'], ...memberTable.map((r) => [r.name, r.requests, r.topFeature, r.cost, r.lastActive])];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `team-analytics-${days}d.csv`; a.click();
  };

  if (!isTeam) return (
    <div className="max-w-2xl mx-auto text-center py-20">
      <Lock size={48} className="mx-auto mb-4" style={{ color: 'var(--text-3)' }} />
      <h1 className="text-2xl font-bold mb-2">Team Analytics</h1>
      <p className="text-sm mb-6" style={{ color: 'var(--text-2)' }}>Track team usage and costs. Available on the Team plan.</p>
      <Link href="/billing" className="btn-primary inline-block">Upgrade to Team</Link>
    </div>
  );

  if (isLoading) return <div className="flex items-center justify-center py-32"><Loader2 size={28} className="animate-spin" style={{ color: 'var(--primary)' }} /></div>;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Team Analytics</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>Usage insights for your team</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
            {[7, 30, 90].map((d) => (
              <button key={d} onClick={() => setDays(d)} className="px-3 py-1.5 text-xs font-medium transition-colors"
                style={{ background: days === d ? 'var(--primary)' : 'var(--card)', color: days === d ? '#fff' : 'var(--text-2)' }}>
                {d}d
              </button>
            ))}
          </div>
          <button className="btn-secondary flex items-center gap-2 text-sm" onClick={exportCSV}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Requests', value: metrics.totalRequests, icon: TrendingUp, color: 'text-blue-400' },
          { label: 'Total Cost', value: `₹${metrics.totalCost}`, icon: DollarSign, color: 'text-green-400' },
          { label: 'Avg per Member', value: metrics.avgPerMember, icon: Users, color: 'text-purple-400' },
          { label: 'Top Feature', value: metrics.topFeature, icon: Zap, color: 'text-yellow-400' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="glass-card p-4">
              <Icon size={20} className={`${s.color} mb-2`} />
              <p className="text-2xl font-bold truncate">{s.value}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>{s.label}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <h2 className="font-semibold mb-4 text-sm">Requests per Member</h2>
          {memberBarData.length === 0 ? <p className="text-center py-12 text-sm" style={{ color: 'var(--text-2)' }}>No data yet</p> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={memberBarData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-3)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-3)' }} />
                <Tooltip {...TOOLTIP_STYLE} />
                <Bar dataKey="requests" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="glass-card p-5">
          <h2 className="font-semibold mb-4 text-sm">Usage by Feature</h2>
          {pieData.length === 0 ? <p className="text-center py-12 text-sm" style={{ color: 'var(--text-2)' }}>No data yet</p> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value">
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip {...TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="glass-card p-5">
        <h2 className="font-semibold mb-4 text-sm">Daily Usage</h2>
        {dailyData.length === 0 ? <p className="text-center py-12 text-sm" style={{ color: 'var(--text-2)' }}>No data yet</p> : (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={dailyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-3)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-3)' }} />
              <Tooltip {...TOOLTIP_STYLE} />
              <Line type="monotone" dataKey="count" stroke="var(--primary)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <h2 className="font-semibold text-sm">Member Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-3)' }}>
                {['Name', 'Requests', 'Top Feature', 'Cost Estimate', 'Last Active'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {memberTable.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-10 text-sm" style={{ color: 'var(--text-2)' }}>No members found</td></tr>
              ) : memberTable.map((row) => (
                <tr key={row.id} className="hover:bg-white/5 transition-colors" style={{ borderBottom: '1px solid var(--border)' }}>
                  <td className="px-4 py-3 font-medium">{row.name}</td>
                  <td className="px-4 py-3">{row.requests}</td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-2)' }}>{row.topFeature}</td>
                  <td className="px-4 py-3">{row.cost}</td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-3)' }}>{row.lastActive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
