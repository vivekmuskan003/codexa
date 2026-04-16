'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Users, BarChart2, BookOpen, Lock, Plus, Calendar, Crown, Activity, DollarSign, Loader2 } from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import api from '@/lib/axios';
import { formatRelativeTime, FEATURE_LABELS } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function TeamPage() {
  const { user } = useUserStore();
  const isTeam = user?.plan === 'TEAM';
  const qc = useQueryClient();
  const [teamName, setTeamName] = useState('');

  const { data: team, isLoading } = useQuery({
    queryKey: ['team'],
    queryFn: () => api.get('/api/team').then((r) => r.data),
    enabled: isTeam,
    retry: false,
  });

  const { data: analytics } = useQuery({
    queryKey: ['team-analytics-summary'],
    queryFn: () => api.get('/api/team/analytics?days=30').then((r) => r.data),
    enabled: isTeam && !!team,
    retry: false,
  });

  const { data: sessions } = useQuery({
    queryKey: ['team-recent-sessions'],
    queryFn: () => api.get('/api/user/sessions?limit=5').then((r) => r.data),
    enabled: isTeam,
  });

  const createTeam = useMutation({
    mutationFn: (name: string) => api.post('/api/team', { name }),
    onSuccess: () => {
      toast.success('Team created!');
      qc.invalidateQueries({ queryKey: ['team'] });
    },
  });

  if (!isTeam) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <Lock size={48} className="mx-auto mb-4" style={{ color: 'var(--text-3)' }} />
        <h1 className="text-2xl font-bold mb-2">Team Workspace</h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-2)' }}>
          Collaborate with your team, share prompts, and track usage together. Available on the Team plan.
        </p>
        <Link href="/billing" className="btn-primary inline-block">Upgrade to Team — ₹3,999/mo</Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={28} className="animate-spin" style={{ color: 'var(--primary)' }} />
      </div>
    );
  }

  if (!team || team?.error === 'no_team') {
    return (
      <div className="max-w-md mx-auto py-20">
        <div className="glass-card p-8 text-center">
          <Users size={40} className="mx-auto mb-4" style={{ color: 'var(--primary)' }} />
          <h1 className="text-xl font-bold mb-2">Create Your Team</h1>
          <p className="text-sm mb-6" style={{ color: 'var(--text-2)' }}>Give your team a name to get started.</p>
          <input className="input-field mb-3" placeholder="e.g. Acme Engineering"
            value={teamName} onChange={(e) => setTeamName(e.target.value)} />
          <button className="btn-primary w-full flex items-center justify-center gap-2"
            disabled={!teamName.trim() || createTeam.isPending}
            onClick={() => createTeam.mutate(teamName.trim())}>
            {createTeam.isPending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            Create Team
          </button>
        </div>
      </div>
    );
  }

  const memberCount = team?.members?.length ?? 0;
  const totalRequests = analytics?.usage?.length ?? 0;
  const costEstimate = ((analytics?.usage?.reduce((acc: number, u: { tokensUsed?: number }) => acc + (u.tokensUsed || 0), 0) ?? 0) * 0.000002 * 83).toFixed(2);

  const stats = [
    { label: 'Total Members', value: memberCount, icon: Users, color: 'text-blue-400' },
    { label: 'Sessions This Month', value: totalRequests, icon: Activity, color: 'text-green-400' },
    { label: 'Max Members', value: `${memberCount} / ${team.maxMembers ?? 10}`, icon: BookOpen, color: 'text-purple-400' },
    { label: 'AI Cost This Month', value: `₹${costEstimate}`, icon: DollarSign, color: 'text-yellow-400' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{team.name}</h1>
            <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: 'var(--primary)', color: '#fff' }}>TEAM</span>
          </div>
          <div className="flex items-center gap-4 mt-1 text-sm" style={{ color: 'var(--text-2)' }}>
            <span className="flex items-center gap-1"><Users size={13} /> {memberCount} members</span>
            <span className="flex items-center gap-1"><Calendar size={13} /> Created {formatRelativeTime(team.createdAt)}</span>
          </div>
        </div>
        <Crown size={28} style={{ color: 'var(--primary)' }} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="glass-card p-4">
              <Icon size={20} className={`${s.color} mb-2`} />
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>{s.label}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/team/members" className="glass-card p-5 hover:border-primary/40 transition-all">
          <Users size={24} className="text-blue-400 mb-3" />
          <h3 className="font-semibold">Members</h3>
          <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>Manage team members and invites</p>
        </Link>
        <Link href="/team/prompts" className="glass-card p-5 hover:border-primary/40 transition-all">
          <BookOpen size={24} className="text-purple-400 mb-3" />
          <h3 className="font-semibold">Shared Prompts</h3>
          <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>Browse and manage the team prompt library</p>
        </Link>
        <Link href="/team/analytics" className="glass-card p-5 hover:border-primary/40 transition-all">
          <BarChart2 size={24} className="text-green-400 mb-3" />
          <h3 className="font-semibold">Analytics</h3>
          <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>Track usage, costs, and activity</p>
        </Link>
      </div>

      <div className="glass-card p-5">
        <h2 className="font-semibold mb-4">Recent Team Activity</h2>
        {sessions?.sessions?.length ? (
          <div className="space-y-2">
            {sessions.sessions.slice(0, 5).map((s: { id: string; feature: string; title: string; createdAt: string }) => (
              <div key={s.id} className="flex items-center gap-3 p-2.5 rounded-lg" style={{ background: 'var(--bg)' }}>
                <span className="text-lg">⚡</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{s.title}</p>
                  <p className="text-xs" style={{ color: 'var(--text-3)' }}>{FEATURE_LABELS[s.feature] ?? s.feature}</p>
                </div>
                <span className="text-xs" style={{ color: 'var(--text-3)' }}>{formatRelativeTime(s.createdAt)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-center py-8" style={{ color: 'var(--text-2)' }}>No recent activity yet.</p>
        )}
      </div>
    </div>
  );
}
