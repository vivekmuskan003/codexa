'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Shield, Crown, User, Loader2, Lock, Mail, Copy, Trash2, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useUserStore } from '@/store/userStore';
import api from '@/lib/axios';
import { formatRelativeTime } from '@/lib/utils';

interface Member { id: string; name: string | null; email: string; avatarUrl: string | null; teamRole: string; createdAt: string; }
interface Invite { id: string; email: string; role: string; token: string; expiresAt: string; }

export default function MembersPage() {
  const { user } = useUserStore();
  const isTeam = user?.plan === 'TEAM';
  const qc = useQueryClient();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');

  const { data: team, isLoading } = useQuery({
    queryKey: ['team'],
    queryFn: () => api.get('/api/team').then((r) => r.data),
    enabled: isTeam,
    retry: false,
  });

  const sendInvite = useMutation({
    mutationFn: () => api.post('/api/team/invite', { email: inviteEmail, role: inviteRole }),
    onSuccess: () => { toast.success('Invite sent!'); setInviteEmail(''); setShowInvite(false); qc.invalidateQueries({ queryKey: ['team'] }); },
    onError: () => toast.error('Failed to send invite'),
  });

  const removeMember = useMutation({
    mutationFn: (memberId: string) => api.delete(`/api/team/members/${memberId}`),
    onSuccess: () => { toast.success('Member removed'); qc.invalidateQueries({ queryKey: ['team'] }); },
  });

  const copyInviteLink = (token: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/invite/${token}`);
    toast.success('Invite link copied!');
  };

  if (!isTeam) return (
    <div className="max-w-2xl mx-auto text-center py-20">
      <Lock size={48} className="mx-auto mb-4" style={{ color: 'var(--text-3)' }} />
      <h1 className="text-2xl font-bold mb-2">Team Members</h1>
      <p className="text-sm mb-6" style={{ color: 'var(--text-2)' }}>Manage your team on the Team plan.</p>
      <Link href="/billing" className="btn-primary inline-block">Upgrade to Team</Link>
    </div>
  );

  if (isLoading) return <div className="flex items-center justify-center py-32"><Loader2 size={28} className="animate-spin" style={{ color: 'var(--primary)' }} /></div>;

  const members: Member[] = team?.members ?? [];
  const invites: Invite[] = team?.invites ?? [];
  // Owner is determined by team.ownerId, not user system role
  const isOwner = team?.ownerId === user?.id;
  const isAdmin = isOwner; // extend later with admin role support

  const ROLE_ICON: Record<string, React.ReactNode> = {
    OWNER: <Crown size={12} className="text-yellow-400" />,
    ADMIN: <Shield size={12} className="text-blue-400" />,
    MEMBER: <User size={12} className="text-gray-400" />,
  };
  const ROLE_STYLE: Record<string, string> = {
    OWNER: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
    ADMIN: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    MEMBER: 'bg-gray-500/10 text-gray-400 border border-gray-500/20',
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Team Members</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>{members.length} member{members.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Invite section — always visible to owner */}
      {isAdmin && (
        <div className="glass-card p-5">
          <h3 className="font-semibold mb-1">Invite a Member</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-2)' }}>Send an email invite or share a link. Invites expire in 72 hours.</p>
          <div className="flex gap-3 flex-wrap">
            <input className="input-field flex-1 min-w-48" placeholder="colleague@company.com" type="email"
              value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && inviteEmail.trim() && sendInvite.mutate()} />
            <select className="input-field w-36" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} aria-label="Role">
              <option value="MEMBER">Member</option>
              <option value="ADMIN">Admin</option>
            </select>
            <button className="btn-primary flex items-center gap-2" disabled={!inviteEmail.trim() || sendInvite.isPending} onClick={() => sendInvite.mutate()}>
              {sendInvite.isPending ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />} Send Invite
            </button>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
            <span className="text-xs" style={{ color: 'var(--text-3)' }}>or</span>
            <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
          </div>
          <button className="btn-secondary w-full mt-3 flex items-center justify-center gap-2 text-sm"
            onClick={() => {
              const link = `${window.location.origin}/signup?team=${team?.id}`;
              navigator.clipboard.writeText(link);
              toast.success('Team signup link copied!');
            }}>
            <Copy size={14} /> Copy team signup link
          </button>
        </div>
      )}

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
          <Users size={16} style={{ color: 'var(--primary)' }} />
          <h2 className="font-semibold">Members</h2>
        </div>
        {members.length === 0 ? (
          <p className="text-center py-12 text-sm" style={{ color: 'var(--text-2)' }}>No members yet.</p>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {members.map((member) => (
              <div key={member.id} className="flex items-center gap-4 p-4 hover:bg-white/5 transition-colors">
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                  style={{ background: 'var(--primary)', color: '#fff' }}>
                  {(member.name?.[0] ?? member.email[0]).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{member.name ?? '—'}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-3)' }}>{member.email}</p>
                </div>
                <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${ROLE_STYLE[member.teamRole] ?? ROLE_STYLE.MEMBER}`}>
                  {ROLE_ICON[member.teamRole]} {member.teamRole}
                </span>
                <span className="text-xs hidden md:block shrink-0" style={{ color: 'var(--text-3)' }}>
                  Joined {formatRelativeTime(member.createdAt)}
                </span>
                {isOwner && member.id !== user?.id && member.teamRole !== 'OWNER' && (
                  <button className="p-1.5 rounded hover:bg-red-500/10 transition-colors shrink-0" style={{ color: 'var(--text-3)' }}
                    title="Remove member"
                    onClick={() => { if (confirm(`Remove ${member.name ?? member.email}?`)) removeMember.mutate(member.id); }}>
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {invites.length > 0 && (
        <div className="glass-card overflow-hidden">
          <div className="p-4 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
            <Mail size={16} style={{ color: 'var(--primary)' }} />
            <h2 className="font-semibold">Pending Invites</h2>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {invites.map((invite) => (
              <div key={invite.id} className="flex items-center gap-4 p-4">
                <Mail size={16} style={{ color: 'var(--text-3)' }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{invite.email}</p>
                  <p className="text-xs" style={{ color: 'var(--text-3)' }}>{invite.role} · Expires {formatRelativeTime(invite.expiresAt)}</p>
                </div>
                <button className="btn-secondary text-xs flex items-center gap-1" onClick={() => copyInviteLink(invite.token)}>
                  <Copy size={12} /> Copy link
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
