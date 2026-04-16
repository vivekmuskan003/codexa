'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi from '@/lib/adminApi';
import { formatDate } from '@/lib/utils';
import { AdminGuard } from '@/components/admin/AdminGuard';

interface Feedback {
  id: string;
  message: string;
  type: string;
  status: string;
  priority: boolean;
  createdAt: string;
  user: { name: string | null; email: string } | null;
  email: string | null;
}

const TYPE_COLORS: Record<string, string> = {
  BUG: 'bg-red-500/15 text-red-400',
  FEATURE: 'bg-blue-500/15 text-blue-400',
  BILLING: 'bg-yellow-500/15 text-yellow-400',
  GENERAL: 'bg-[#2D2D4E] text-[#94A3B8]',
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  OPEN: <Clock size={12} className="text-yellow-400" />,
  IN_PROGRESS: <AlertCircle size={12} className="text-blue-400" />,
  RESOLVED: <CheckCircle size={12} className="text-green-400" />,
  CLOSED: <CheckCircle size={12} className="text-[#94A3B8]" />,
};

export default function AdminFeedbackPage() {
  return <AdminGuard><FeedbackContent /></AdminGuard>;
}

function FeedbackContent() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Feedback | null>(null);
  const [reply, setReply] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-feedback', filterStatus, filterType],
    queryFn: () => adminApi.get(`/api/admin/feedback?status=${filterStatus}&type=${filterType}`).then((r) => r.data),
  });

  const handleReply = async () => {
    if (!selected || !reply.trim()) return;
    await adminApi.patch(`/api/admin/feedback/${selected.id}`, { reply, status: 'RESOLVED' });
    toast.success('Reply sent');
    setSelected(null);
    setReply('');
    qc.invalidateQueries({ queryKey: ['admin-feedback'] });
  };

  const handleStatusChange = async (id: string, status: string) => {
    await adminApi.patch(`/api/admin/feedback/${id}`, { status });
    toast.success('Status updated');
    qc.invalidateQueries({ queryKey: ['admin-feedback'] });
  };

  const feedbackList: Feedback[] = data?.feedback || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Feedback</h1>
          <p className="text-[#94A3B8] text-sm mt-0.5">{data?.total || 0} total submissions</p>
        </div>
        <div className="flex gap-2">
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
            className="bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none" aria-label="Filter type">
            <option value="">All types</option>
            <option value="BUG">Bug</option>
            <option value="FEATURE">Feature</option>
            <option value="BILLING">Billing</option>
            <option value="GENERAL">General</option>
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none" aria-label="Filter status">
            <option value="">All status</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </div>
      </div>

      <div className="flex gap-4">
        {/* List */}
        <div className="flex-1 bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl overflow-hidden">
          {feedbackList.length === 0 ? (
            <div className="p-12 text-center text-[#94A3B8] text-sm">
              <MessageSquare size={32} className="mx-auto mb-3 opacity-30" />
              No feedback yet
            </div>
          ) : (
            <div className="divide-y divide-[#1E1E3A]">
              {feedbackList.map((f) => (
                <div key={f.id} onClick={() => { setSelected(f); setReply(''); }}
                  className={`p-4 cursor-pointer hover:bg-[#1A1A2E] transition-colors ${selected?.id === f.id ? 'bg-[#1A1A2E] border-l-2 border-indigo-500' : ''}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${TYPE_COLORS[f.type] || TYPE_COLORS.GENERAL}`}>
                      {f.type}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-[#94A3B8]">
                      {STATUS_ICONS[f.status]} {f.status}
                    </span>
                    {f.priority && <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-400">PRIORITY</span>}
                    <span className="text-[10px] text-[#94A3B8] ml-auto">{formatDate(f.createdAt)}</span>
                  </div>
                  <p className="text-sm text-white line-clamp-2">{f.message}</p>
                  <p className="text-xs text-[#94A3B8] mt-1">{f.user?.email || f.email || 'Anonymous'}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail */}
        {selected && (
          <div className="w-80 bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl flex flex-col shrink-0">
            <div className="p-4 border-b border-[#1E1E3A] flex items-center justify-between">
              <h3 className="font-semibold text-white text-sm">Reply</h3>
              <button onClick={() => setSelected(null)} className="text-[#94A3B8] hover:text-white text-xs">✕</button>
            </div>

            <div className="p-4 flex-1 space-y-3">
              <div className="p-3 bg-[#1A1A2E] rounded-lg">
                <p className="text-xs text-[#94A3B8] mb-1">{selected.user?.email || selected.email || 'Anonymous'}</p>
                <p className="text-sm text-white">{selected.message}</p>
              </div>

              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">Change status</label>
                <select
                  defaultValue={selected.status}
                  onChange={(e) => handleStatusChange(selected.id, e.target.value)}
                  className="w-full bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-xs focus:outline-none"
                  aria-label="Status">
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">Reply to user</label>
                <textarea value={reply} onChange={(e) => setReply(e.target.value)}
                  className="w-full bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg p-3 text-sm h-28 resize-none focus:outline-none focus:border-indigo-500"
                  placeholder="Write your reply..." />
              </div>
            </div>

            <div className="p-4 border-t border-[#1E1E3A]">
              <button onClick={handleReply} disabled={!reply.trim()}
                className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 text-white font-medium py-2 rounded-lg text-sm transition-colors">
                Send reply & resolve
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
