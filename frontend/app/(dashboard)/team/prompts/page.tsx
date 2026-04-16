'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Loader2, Lock, Trash2, Edit2, X, BookOpen } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useUserStore } from '@/store/userStore';
import api from '@/lib/axios';
import { formatRelativeTime } from '@/lib/utils';

const FEATURES = [
  { key: 'ALL', label: 'All' },
  { key: 'CODE_REVIEW', label: 'Code Review' },
  { key: 'SQL_BUILDER', label: 'SQL Builder' },
  { key: 'ERROR_EXPLAINER', label: 'Error Explainer' },
  { key: 'DOC_GENERATOR', label: 'Doc Generator' },
  { key: 'TEST_WRITER', label: 'Test Writer' },
  { key: 'STACK_MIGRATOR', label: 'Stack Migrator' },
  { key: 'SECURITY_SCANNER', label: 'Security Scanner' },
];

const FEATURE_COLORS: Record<string, string> = {
  CODE_REVIEW: '#6366f1', DOC_GENERATOR: '#22c55e', ERROR_EXPLAINER: '#ef4444',
  STACK_MIGRATOR: '#eab308', TEST_WRITER: '#a855f7', SQL_BUILDER: '#06b6d4',
  SECURITY_SCANNER: '#f97316', TEAM_WORKSPACE: '#ec4899',
};

const FEATURE_ROUTES: Record<string, string> = {
  CODE_REVIEW: '/code-review', DOC_GENERATOR: '/doc-generator', ERROR_EXPLAINER: '/error-explainer',
  STACK_MIGRATOR: '/stack-migrator', TEST_WRITER: '/test-writer', SQL_BUILDER: '/sql-builder',
  SECURITY_SCANNER: '/security-scanner',
};

interface Prompt { id: string; title: string; description: string; prompt: string; feature: string; usageCount: number; createdBy: string; createdAt: string; }
interface NewPrompt { title: string; feature: string; description: string; prompt: string; }

export default function PromptsPage() {
  const { user } = useUserStore();
  const isTeam = user?.plan === 'TEAM';
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [activeFeature, setActiveFeature] = useState('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<Prompt | null>(null);
  const [form, setForm] = useState<NewPrompt>({ title: '', feature: 'CODE_REVIEW', description: '', prompt: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['team-prompts'],
    queryFn: () => api.get('/api/team/prompts').then((r) => r.data),
    enabled: isTeam,
  });

  const { data: team } = useQuery({
    queryKey: ['team'],
    queryFn: () => api.get('/api/team').then((r) => r.data),
    enabled: isTeam,
    retry: false,
  });

  const createPrompt = useMutation({
    mutationFn: (p: NewPrompt) => api.post('/api/team/prompts', p),
    onSuccess: () => { toast.success('Prompt saved!'); setShowModal(false); setForm({ title: '', feature: 'CODE_REVIEW', description: '', prompt: '' }); qc.invalidateQueries({ queryKey: ['team-prompts'] }); },
  });

  const deletePrompt = useMutation({
    mutationFn: (id: string) => api.delete(`/api/team/prompts/${id}`),
    onSuccess: () => { toast.success('Prompt deleted'); qc.invalidateQueries({ queryKey: ['team-prompts'] }); },
  });

  const usePrompt = (p: Prompt) => {
    localStorage.setItem('codexa_prefill_prompt', JSON.stringify({ prompt: p.prompt, feature: p.feature }));
    window.location.href = FEATURE_ROUTES[p.feature] ?? '/dashboard';
  };

  if (!isTeam) return (
    <div className="max-w-2xl mx-auto text-center py-20">
      <Lock size={48} className="mx-auto mb-4" style={{ color: 'var(--text-3)' }} />
      <h1 className="text-2xl font-bold mb-2">Shared Prompts</h1>
      <p className="text-sm mb-6" style={{ color: 'var(--text-2)' }}>Share prompts across your team. Available on the Team plan.</p>
      <Link href="/billing" className="btn-primary inline-block">Upgrade to Team</Link>
    </div>
  );

  const prompts: Prompt[] = data?.prompts ?? [];
  const members = team?.members ?? [];
  const currentUserRole = members.find((m: { id: string }) => m.id === user?.id)?.role ?? 'MEMBER';
  const isAdmin = currentUserRole === 'OWNER' || currentUserRole === 'ADMIN';

  const filtered = prompts.filter((p) => {
    const matchFeature = activeFeature === 'ALL' || p.feature === activeFeature;
    const matchSearch = !search || p.title.toLowerCase().includes(search.toLowerCase()) || p.description?.toLowerCase().includes(search.toLowerCase());
    return matchFeature && matchSearch;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Shared Prompts</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>{prompts.length} prompt{prompts.length !== 1 ? 's' : ''} in library</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => { setEditingPrompt(null); setForm({ title: '', feature: 'CODE_REVIEW', description: '', prompt: '' }); setShowModal(true); }}>
          <Plus size={15} /> Add Prompt
        </button>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-3)' }} />
          <input className="input-field pl-9" placeholder="Search prompts..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {FEATURES.map((f) => (
            <button key={f.key} onClick={() => setActiveFeature(f.key)}
              className="text-xs px-3 py-1.5 rounded-full font-medium transition-all"
              style={{ background: activeFeature === f.key ? 'var(--primary)' : 'var(--card)', color: activeFeature === f.key ? '#fff' : 'var(--text-2)', border: '1px solid var(--border)' }}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-24"><Loader2 size={28} className="animate-spin" style={{ color: 'var(--primary)' }} /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen size={40} className="mx-auto mb-3" style={{ color: 'var(--text-3)' }} />
          <p className="font-medium">No prompts found</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>Add the first prompt to your team library.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const color = FEATURE_COLORS[p.feature] ?? '#6366f1';
            const canEdit = isAdmin || p.createdBy === user?.id;
            return (
              <div key={p.id} className="glass-card p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-sm leading-snug">{p.title}</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full shrink-0 font-medium"
                    style={{ background: `${color}22`, color, border: `1px solid ${color}44` }}>
                    {FEATURES.find((f) => f.key === p.feature)?.label ?? p.feature}
                  </span>
                </div>
                {p.description && <p className="text-xs line-clamp-2" style={{ color: 'var(--text-2)' }}>{p.description}</p>}
                <div className="flex items-center gap-3 text-xs mt-auto" style={{ color: 'var(--text-3)' }}>
                  <span>Used {p.usageCount}×</span><span>·</span><span>{formatRelativeTime(p.createdAt)}</span>
                </div>
                <div className="flex items-center gap-2 pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
                  <button className="btn-primary text-xs flex-1" onClick={() => usePrompt(p)}>Use this prompt</button>
                  {canEdit && (
                    <>
                      <button className="p-1.5 rounded hover:bg-white/5 transition-colors" style={{ color: 'var(--text-3)' }}
                        onClick={() => { setEditingPrompt(p); setForm({ title: p.title, feature: p.feature, description: p.description, prompt: p.prompt }); setShowModal(true); }}>
                        <Edit2 size={13} />
                      </button>
                      <button className="p-1.5 rounded hover:bg-red-500/10 transition-colors" style={{ color: 'var(--text-3)' }}
                        onClick={() => { if (confirm('Delete this prompt?')) deletePrompt.mutate(p.id); }}>
                        <Trash2 size={13} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)' }}>
          <div className="w-full max-w-lg rounded-2xl p-6 space-y-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-lg">{editingPrompt ? 'Edit Prompt' : 'Add New Prompt'}</h2>
              <button onClick={() => setShowModal(false)} style={{ color: 'var(--text-3)' }}><X size={18} /></button>
            </div>
            <input className="input-field" placeholder="Prompt title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            <select className="input-field" value={form.feature} onChange={(e) => setForm((f) => ({ ...f, feature: e.target.value }))} aria-label="Feature">
              {FEATURES.filter((f) => f.key !== 'ALL').map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select>
            <input className="input-field" placeholder="Short description (optional)" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            <textarea className="input-field min-h-32 resize-y" placeholder="Prompt text..." value={form.prompt} onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))} />
            <div className="flex gap-3 justify-end">
              <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary flex items-center gap-2" disabled={createPrompt.isPending} onClick={() => { if (!form.title.trim() || !form.prompt.trim()) { toast.error('Title and prompt required'); return; } createPrompt.mutate(form); }}>
                {createPrompt.isPending ? <Loader2 size={14} className="animate-spin" /> : null} Save Prompt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
