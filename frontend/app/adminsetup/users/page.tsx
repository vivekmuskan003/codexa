'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Trash2, Crown, Mail, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi from '@/lib/adminApi';
import { formatDate } from '@/lib/utils';
import { AdminGuard } from '@/components/admin/AdminGuard';

// ... rest of file
export default function AdminUsersPage() {
  return <AdminGuard><UsersContent /></AdminGuard>;
}

interface AdminUser {
  id: string;
  name: string | null;
  email: string;
  plan: string;
  isSuspended: boolean;
  requestsUsed: number;
  requestsLimit: number;
  createdAt: string;
  lastLoginAt: string | null;
}

const PLAN_COLORS: Record<string, string> = {
  FREE: 'bg-[#2D2D4E] text-[#94A3B8]',
  PRO:  'bg-indigo-500/20 text-indigo-400',
  TEAM: 'bg-purple-500/20 text-purple-400',
};

function UsersContent() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [plan, setPlan] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [editPlan, setEditPlan] = useState('');
  const [editLimit, setEditLimit] = useState('');
  const [suspendReason, setSuspendReason] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', page, search, plan, status],
    queryFn: () => adminApi.get(`/api/admin/users?page=${page}&limit=50&search=${search}&plan=${plan}&status=${status}`).then((r) => r.data),
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-users'] });

  const handleUpgradePlan = async (userId: string, newPlan: string) => {
    await adminApi.patch(`/api/admin/users/${userId}/plan`, { plan: newPlan });
    toast.success(`Plan updated to ${newPlan}`);
    refresh();
    if (selected?.id === userId) setSelected({ ...selected, plan: newPlan });
  };

  const handleToggleSuspend = async (user: AdminUser) => {
    await adminApi.patch(`/api/admin/users/${user.id}`, {
      isSuspended: !user.isSuspended,
      suspendedReason: !user.isSuspended ? suspendReason : null,
    });
    toast.success(user.isSuspended ? 'User reactivated' : 'User suspended');
    refresh();
    setSelected(null);
  };

  const handleDelete = async (user: AdminUser) => {
    if (!confirm(`Permanently delete ${user.email}? This cannot be undone.`)) return;
    await adminApi.delete(`/api/admin/users/${user.id}`);
    toast.success('User deleted');
    refresh();
    setSelected(null);
  };

  const handleUpdateLimit = async (userId: string) => {
    await adminApi.patch(`/api/admin/users/${userId}`, { requestsLimit: parseInt(editLimit) });
    toast.success('Request limit updated');
    refresh();
  };

  const handleSendEmail = async (userId: string, message: string) => {
    await adminApi.post(`/api/admin/users/${userId}/email`, { subject: 'Message from Codexa', message });
    toast.success('Email sent');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Users {data?.total ? `(${data.total})` : ''}</h1>
        <button onClick={refresh} className="p-2 rounded-lg bg-[#1A1A2E] border border-[#2D2D4E] text-[#94A3B8] hover:text-white transition-colors">
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg pl-8 pr-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
            placeholder="Search by name or email..." />
        </div>
        <select value={plan} onChange={(e) => { setPlan(e.target.value); setPage(1); }}
          className="bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm focus:outline-none" aria-label="Filter plan">
          <option value="">All plans</option>
          <option value="FREE">Free</option>
          <option value="PRO">Pro</option>
          <option value="TEAM">Team</option>
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm focus:outline-none" aria-label="Filter status">
          <option value="">All status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <div className="flex gap-4">
        {/* Table */}
        <div className="flex-1 bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-[#94A3B8] text-sm">Loading users...</div>
          ) : (
            <>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#1E1E3A]">
                    {['Name / Email', 'Plan', 'Status', 'Requests', 'Joined', 'Actions'].map((h) => (
                      <th key={h} className="text-left p-3 text-xs font-semibold text-[#94A3B8]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data?.users?.map((u: AdminUser) => (
                    <tr key={u.id}
                      onClick={() => { setSelected(u); setEditPlan(u.plan); setEditLimit(String(u.requestsLimit)); }}
                      className={`border-b border-[#1E1E3A] hover:bg-[#1A1A2E] cursor-pointer transition-colors ${selected?.id === u.id ? 'bg-[#1A1A2E]' : ''}`}>
                      <td className="p-3">
                        <p className="text-sm text-white font-medium">{u.name || '—'}</p>
                        <p className="text-xs text-[#94A3B8]">{u.email}</p>
                      </td>
                      <td className="p-3">
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${PLAN_COLORS[u.plan]}`}>{u.plan}</span>
                      </td>
                      <td className="p-3">
                        <span className={`text-xs px-2 py-0.5 rounded ${u.isSuspended ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'}`}>
                          {u.isSuspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-[#94A3B8]">{u.requestsUsed} / {u.requestsLimit === 999999 ? '∞' : u.requestsLimit}</td>
                      <td className="p-3 text-xs text-[#94A3B8]">{formatDate(u.createdAt)}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {/* Quick plan upgrade */}
                          <div className="relative group">
                            <button className="p-1.5 rounded bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 transition-colors" title="Change plan">
                              <Crown size={12} />
                            </button>
                            <div className="absolute right-0 top-7 hidden group-hover:flex flex-col bg-[#1A1A2E] border border-[#2D2D4E] rounded-lg overflow-hidden z-10 shadow-xl">
                              {['FREE', 'PRO', 'TEAM'].map((p) => (
                                <button key={p} onClick={() => handleUpgradePlan(u.id, p)}
                                  className={`px-4 py-2 text-xs text-left hover:bg-[#2D2D4E] transition-colors ${u.plan === p ? 'text-indigo-400 font-bold' : 'text-white'}`}>
                                  {p}
                                </button>
                              ))}
                            </div>
                          </div>
                          <button onClick={() => handleDelete(u)} className="p-1.5 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors" title="Delete user">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!data?.users?.length && (
                <div className="p-8 text-center text-[#94A3B8] text-sm">No users found</div>
              )}
            </>
          )}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="w-72 bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-4 space-y-4 shrink-0">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-white text-sm">User Details</h3>
              <button onClick={() => setSelected(null)} className="text-[#94A3B8] hover:text-white text-xs">✕</button>
            </div>

            <div>
              <p className="text-white font-medium text-sm">{selected.name || 'No name'}</p>
              <p className="text-[#94A3B8] text-xs break-all">{selected.email}</p>
              <p className="text-[#94A3B8] text-xs mt-1">Joined {formatDate(selected.createdAt)}</p>
              {selected.lastLoginAt && <p className="text-[#94A3B8] text-xs">Last login {formatDate(selected.lastLoginAt)}</p>}
            </div>

            {/* Change plan */}
            <div>
              <p className="text-xs font-semibold text-[#94A3B8] mb-2 uppercase tracking-wide">Change Plan</p>
              <div className="flex gap-1">
                {['FREE', 'PRO', 'TEAM'].map((p) => (
                  <button key={p} onClick={() => handleUpgradePlan(selected.id, p)}
                    className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors ${
                      selected.plan === p ? 'bg-indigo-500 text-white' : 'bg-[#1A1A2E] text-[#94A3B8] hover:text-white border border-[#2D2D4E]'
                    }`}>{p}</button>
                ))}
              </div>
            </div>

            {/* Request limit */}
            <div>
              <p className="text-xs font-semibold text-[#94A3B8] mb-2 uppercase tracking-wide">Request Limit</p>
              <div className="flex gap-2">
                <input value={editLimit} onChange={(e) => setEditLimit(e.target.value)} type="number"
                  className="flex-1 bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded px-2 py-1.5 text-xs focus:outline-none focus:border-indigo-500" />
                <button onClick={() => handleUpdateLimit(selected.id)}
                  className="px-3 py-1.5 bg-indigo-500 text-white rounded text-xs hover:bg-indigo-600 transition-colors">
                  Set
                </button>
              </div>
            </div>

            {/* Suspend */}
            <div>
              <p className="text-xs font-semibold text-[#94A3B8] mb-2 uppercase tracking-wide">Account Status</p>
              {!selected.isSuspended && (
                <input value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)}
                  className="w-full bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded px-2 py-1.5 text-xs mb-2 focus:outline-none"
                  placeholder="Suspension reason (optional)" />
              )}
              <button onClick={() => handleToggleSuspend(selected)}
                className={`w-full py-1.5 rounded text-xs font-medium transition-colors ${
                  selected.isSuspended
                    ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                    : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                }`}>
                {selected.isSuspended ? 'Reactivate Account' : 'Suspend Account'}
              </button>
            </div>

            {/* Send email */}
            <div>
              <p className="text-xs font-semibold text-[#94A3B8] mb-2 uppercase tracking-wide">Send Email</p>
              <textarea id={`msg-${selected.id}`} rows={3}
                className="w-full bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded px-2 py-1.5 text-xs resize-none focus:outline-none mb-2"
                placeholder="Type a message to send..." />
              <button onClick={() => {
                const el = document.getElementById(`msg-${selected.id}`) as HTMLTextAreaElement;
                handleSendEmail(selected.id, el.value);
              }} className="w-full py-1.5 bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded text-xs hover:bg-[#2D2D4E] transition-colors flex items-center justify-center gap-1">
                <Mail size={11} /> Send email
              </button>
            </div>

            {/* Delete */}
            <button onClick={() => handleDelete(selected)}
              className="w-full py-1.5 bg-red-500/10 text-red-400 rounded text-xs hover:bg-red-500/20 transition-colors flex items-center justify-center gap-1 border border-red-500/20">
              <Trash2 size={11} /> Delete account permanently
            </button>
          </div>
        )}
      </div>

      {/* Pagination */}
      {data?.total > 50 && (
        <div className="flex items-center justify-between text-sm text-[#94A3B8]">
          <span>{data.total} total users</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="px-3 py-1.5 bg-[#1A1A2E] border border-[#2D2D4E] rounded text-white disabled:opacity-40">Prev</button>
            <span className="px-3 py-1.5">Page {page}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={page * 50 >= (data?.total || 0)}
              className="px-3 py-1.5 bg-[#1A1A2E] border border-[#2D2D4E] rounded text-white disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
