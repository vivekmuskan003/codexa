'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend } from 'recharts';
import adminApi from '@/lib/adminApi';
import { formatCost, formatTokens } from '@/lib/utils';
import { AdminGuard } from '@/components/admin/AdminGuard';

const COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#F97316', '#EC4899'];

const TOOLTIP_STYLE = {
  contentStyle: { background: '#1A1A2E', border: '1px solid #2D2D4E', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' },
  labelStyle: { color: '#94A3B8' },
};

export default function AdminAiUsagePage() {
  return <AdminGuard><AiUsageContent /></AdminGuard>;
}

function AiUsageContent() {
  const [days, setDays] = useState('30');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-ai-usage', days],
    queryFn: () => adminApi.get(`/api/admin/ai-usage?days=${days}`).then((r) => r.data),
  });

  const providerData = data?.byProvider?.map((p: { aiProvider: string; _count: { id: number }; _sum: { costUsd: number; totalTokens: number } }) => ({
    name: p.aiProvider === 'ANTHROPIC' ? 'Claude' : 'Groq',
    requests: p._count.id,
    cost: parseFloat((p._sum.costUsd || 0).toFixed(4)),
    tokens: p._sum.totalTokens || 0,
  })) || [];

  const featureData = data?.byFeature?.map((f: { feature: string; _count: { id: number }; _sum: { totalTokens: number; costUsd: number } }) => ({
    name: f.feature.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()),
    requests: f._count.id,
    tokens: f._sum.totalTokens || 0,
    cost: parseFloat((f._sum.costUsd || 0).toFixed(4)),
  })) || [];

  const topUsers = data?.topUsers || [];

  const metrics = [
    { label: 'Total Requests', value: (data?.total?._count?.id || 0).toLocaleString(), color: '#6366F1' },
    { label: 'Total Tokens', value: formatTokens(data?.total?._sum?.totalTokens || 0), color: '#10B981' },
    { label: 'Total Cost', value: formatCost(data?.total?._sum?.costUsd || 0), color: '#F59E0B' },
    { label: 'Avg Cost/Request', value: data?.total?._count?.id ? formatCost((data.total._sum?.costUsd || 0) / data.total._count.id) : '$0', color: '#8B5CF6' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">AI Usage</h1>
          <p className="text-[#94A3B8] text-sm mt-0.5">Monitor AI consumption and costs</p>
        </div>
        <div className="flex gap-1 bg-[#1A1A2E] border border-[#2D2D4E] rounded-lg p-1">
          {['7', '30', '90'].map((d) => (
            <button key={d} onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${days === d ? 'bg-indigo-500 text-white' : 'text-[#94A3B8] hover:text-white'}`}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {metrics.map((m) => (
          <div key={m.label} className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-4">
            <p className="text-xs text-[#94A3B8] mb-1">{m.label}</p>
            <p className="text-2xl font-bold" style={{ color: m.color }}>{isLoading ? '—' : m.value}</p>
          </div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Requests by Feature */}
        <div className="lg:col-span-2 bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-5">
          <h2 className="font-semibold text-white mb-4 text-sm">Requests by Feature</h2>
          {featureData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-[#94A3B8] text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={featureData} margin={{ top: 0, right: 0, left: -20, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E1E3A" />
                <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} angle={-30} textAnchor="end" />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} />
                <Tooltip {...TOOLTIP_STYLE} />
                <Bar dataKey="requests" fill="#6366F1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Provider Split */}
        <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-5">
          <h2 className="font-semibold text-white mb-4 text-sm">Provider Split</h2>
          {providerData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-[#94A3B8] text-sm">No data yet</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={providerData} dataKey="requests" nameKey="name" cx="50%" cy="50%" outerRadius={65} innerRadius={35} paddingAngle={3}>
                    {providerData.map((_: unknown, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip {...TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {providerData.map((p: { name: string; requests: number; cost: number }, i: number) => (
                  <div key={p.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i] }} />
                      <span className="text-white">{p.name}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[#94A3B8]">{p.requests} req · {formatCost(p.cost)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Cost by Feature */}
      <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-5">
        <h2 className="font-semibold text-white mb-4 text-sm">Cost by Feature</h2>
        {featureData.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-[#94A3B8] text-sm">No data yet</div>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={featureData} margin={{ top: 0, right: 0, left: -20, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E1E3A" />
              <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} angle={-30} textAnchor="end" />
              <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} tickFormatter={(v) => `$${v}`} />
              <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [`$${v}`, 'Cost']} />
              <Bar dataKey="cost" fill="#F59E0B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Top Users */}
      {topUsers.length > 0 && (
        <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#1E1E3A]">
            <h2 className="font-semibold text-white text-sm">Top Users by Token Usage</h2>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#1E1E3A]">
                {['User ID', 'Requests', 'Tokens', 'Cost'].map((h) => (
                  <th key={h} className="text-left p-3 text-xs font-semibold text-[#94A3B8]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topUsers.slice(0, 10).map((u: { userId: string; _count: { id: number }; _sum: { totalTokens: number; costUsd: number } }, i: number) => (
                <tr key={i} className="border-b border-[#1E1E3A] hover:bg-[#1A1A2E] transition-colors">
                  <td className="p-3 text-xs text-[#94A3B8] font-mono">{u.userId.slice(0, 16)}...</td>
                  <td className="p-3 text-sm text-white">{u._count.id}</td>
                  <td className="p-3 text-sm text-white">{formatTokens(u._sum.totalTokens || 0)}</td>
                  <td className="p-3 text-sm text-white">{formatCost(u._sum.costUsd || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
