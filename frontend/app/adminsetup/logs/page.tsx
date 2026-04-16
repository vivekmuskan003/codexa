'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import adminApi from '@/lib/adminApi';
import { formatDate, formatCost, formatTokens } from '@/lib/utils';
import { AdminGuard } from '@/components/admin/AdminGuard';

const TABS = [
  { key: 'admin', label: 'Admin Actions' },
  { key: 'ai',    label: 'AI Calls' },
];

export default function AdminLogsPage() {
  return <AdminGuard><LogsContent /></AdminGuard>;
}

function LogsContent() {
  const [type, setType] = useState('admin');

  const { data, refetch, isFetching } = useQuery({
    queryKey: ['admin-logs', type],
    queryFn: () => adminApi.get(`/api/admin/logs?type=${type}`).then((r) => r.data),
    refetchInterval: 30000,
  });

  const logs = Array.isArray(data) ? data : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Logs</h1>
          <p className="text-[#94A3B8] text-sm mt-0.5">System activity and AI call history</p>
        </div>
        <button onClick={() => refetch()}
          className={`p-2 rounded-lg bg-[#1A1A2E] border border-[#2D2D4E] text-[#94A3B8] hover:text-white transition-colors ${isFetching ? 'animate-spin' : ''}`}
          aria-label="Refresh">
          <RefreshCw size={14} />
        </button>
      </div>

      <div className="flex gap-1 bg-[#1A1A2E] border border-[#2D2D4E] rounded-lg p-1 w-fit">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setType(t.key)}
            className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors ${type === t.key ? 'bg-indigo-500 text-white' : 'text-[#94A3B8] hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl overflow-hidden">
        {logs.length === 0 ? (
          <div className="p-12 text-center text-[#94A3B8] text-sm">No logs found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#1E1E3A]">
                  {type === 'admin'
                    ? ['Time', 'Admin', 'Action', 'IP'].map((h) => (
                        <th key={h} className="text-left p-3 text-xs font-semibold text-[#94A3B8]">{h}</th>
                      ))
                    : ['Time', 'User', 'Feature', 'Provider', 'Tokens', 'Cost'].map((h) => (
                        <th key={h} className="text-left p-3 text-xs font-semibold text-[#94A3B8]">{h}</th>
                      ))
                  }
                </tr>
              </thead>
              <tbody>
                {logs.map((log: Record<string, unknown>, i: number) => (
                  <tr key={i} className="border-b border-[#1E1E3A] hover:bg-[#1A1A2E] transition-colors">
                    <td className="p-3 text-xs text-[#94A3B8] whitespace-nowrap">{formatDate(log.createdAt as string)}</td>
                    {type === 'admin' ? (
                      <>
                        <td className="p-3 text-xs text-white">{(log.admin as { name: string } | null)?.name || '—'}</td>
                        <td className="p-3 text-xs text-[#94A3B8] font-mono">{log.action as string}</td>
                        <td className="p-3 text-xs text-[#94A3B8] font-mono">{log.ip as string || '—'}</td>
                      </>
                    ) : (
                      <>
                        <td className="p-3 text-xs text-[#94A3B8]">{(log.user as { email: string } | null)?.email || '—'}</td>
                        <td className="p-3">
                          <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400">
                            {(log.feature as string || '').replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`text-xs px-2 py-0.5 rounded ${log.aiProvider === 'ANTHROPIC' ? 'bg-purple-500/10 text-purple-400' : 'bg-green-500/10 text-green-400'}`}>
                            {log.aiProvider === 'ANTHROPIC' ? 'Claude' : 'Groq'}
                          </span>
                        </td>
                        <td className="p-3 text-xs text-white">{formatTokens(log.totalTokens as number || 0)}</td>
                        <td className="p-3 text-xs text-white">{formatCost(log.costUsd as number || 0)}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
