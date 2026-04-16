'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Search, Trash2, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/axios';
import { formatRelativeTime, FEATURE_LABELS, FEATURE_ICONS } from '@/lib/utils';
import { AiProviderBadge } from '@/components/shared/AiProviderBadge';

interface Session {
  id: string;
  feature: string;
  title: string;
  language: string | null;
  aiProvider: string;
  totalTokens: number;
  durationMs: number | null;
  rating: number | null;
  createdAt: string;
}

export default function HistoryPage() {
  const [search, setSearch] = useState('');
  const [feature, setFeature] = useState('');
  const [page, setPage] = useState(1);

  const { data, refetch } = useQuery({
    queryKey: ['sessions', page, feature],
    queryFn: () => api.get(`/api/user/sessions?page=${page}&limit=20${feature ? `&feature=${feature}` : ''}`).then((r) => r.data),
  });

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this session?')) return;
    await api.delete(`/api/user/sessions/${id}`);
    toast.success('Session deleted');
    refetch();
  };

  const filtered = data?.sessions?.filter((s: Session) =>
    !search || s.title.toLowerCase().includes(search.toLowerCase())
  ) || [];

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Session History</h1>
          <p className="text-text-secondary text-sm mt-1">{data?.total || 0} total sessions</p>
        </div>
      </div>

      <div className="flex gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9 text-sm"
            placeholder="Search sessions..."
          />
        </div>
        <select value={feature} onChange={(e) => setFeature(e.target.value)} className="input-field w-48 text-sm" aria-label="Filter by feature">
          <option value="">All features</option>
          {Object.entries(FEATURE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      <div className="glass-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-text-secondary">
            <p className="text-4xl mb-3">📂</p>
            <p>No sessions found</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((session: Session) => (
              <div key={session.id} className="flex items-center gap-4 p-4 hover:bg-border/20 transition-colors">
                <span className="text-2xl">{FEATURE_ICONS[session.feature] || '⚡'}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{session.title}</p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {FEATURE_LABELS[session.feature]} · {session.language || 'N/A'} · {session.totalTokens.toLocaleString()} tokens
                  </p>
                </div>
                <AiProviderBadge provider={session.aiProvider === 'ANTHROPIC' ? 'anthropic' : 'groq'} />
                <span className="text-xs text-text-secondary hidden sm:block">{formatRelativeTime(session.createdAt)}</span>
                <div className="flex items-center gap-1">
                  <Link href={`/history/${session.id}`} className="p-1.5 rounded hover:bg-border text-text-secondary hover:text-text-primary transition-colors" aria-label="View session">
                    <ExternalLink size={14} />
                  </Link>
                  <button onClick={() => handleDelete(session.id)} className="p-1.5 rounded hover:bg-border text-text-secondary hover:text-danger transition-colors" aria-label="Delete session">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {data?.total > 20 && (
        <div className="flex justify-center gap-2 mt-4">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm px-3 py-1.5">Previous</button>
          <span className="text-text-secondary text-sm py-1.5">Page {page}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page * 20 >= data.total} className="btn-secondary text-sm px-3 py-1.5">Next</button>
        </div>
      )}
    </div>
  );
}
