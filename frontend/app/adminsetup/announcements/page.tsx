'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi from '@/lib/adminApi';

interface Announcement {
  id: string;
  title: string;
  body: string;
  type: string;
  target: string;
  isActive: boolean;
  createdAt: string;
}

import { AdminGuard } from '@/components/admin/AdminGuard';

export default function AdminAnnouncementsPage() {
  return <AdminGuard><AnnouncementsContent /></AdminGuard>;
}

function AnnouncementsContent() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', body: '', type: 'INFO', target: 'ALL', isActive: true, isDismissible: true });

  const { data } = useQuery({
    queryKey: ['admin-announcements'],
    queryFn: () => adminApi.get('/api/admin/announcements').then((r) => r.data),
  });

  const handleCreate = async () => {
    await adminApi.post('/api/admin/announcements', form);
    toast.success('Announcement created');
    setShowForm(false);
    qc.invalidateQueries({ queryKey: ['admin-announcements'] });
  };

  const handleDelete = async (id: string) => {
    await adminApi.delete(`/api/admin/announcements/${id}`);
    toast.success('Deleted');
    qc.invalidateQueries({ queryKey: ['admin-announcements'] });
  };

  const handleToggle = async (a: Announcement) => {
    await adminApi.patch(`/api/admin/announcements/${a.id}`, { isActive: !a.isActive });
    qc.invalidateQueries({ queryKey: ['admin-announcements'] });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-white">Announcements</h1>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white text-sm font-medium px-3 py-2 rounded-lg transition-colors">
          <Plus size={14} /> New
        </button>
      </div>

      {showForm && (
        <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-5 mb-6">
          <h2 className="font-semibold text-white mb-4">Create Announcement</h2>
          <div className="space-y-3">
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary" placeholder="Title" />
            <textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="w-full bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm h-24 resize-none focus:outline-none focus:border-primary" placeholder="Message body" />
            <div className="flex gap-3">
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm" aria-label="Type">
                <option value="INFO">Info</option>
                <option value="WARNING">Warning</option>
                <option value="SUCCESS">Success</option>
              </select>
              <select value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} className="bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm" aria-label="Target">
                <option value="ALL">All users</option>
                <option value="FREE_USERS">Free users</option>
                <option value="PRO_USERS">Pro users</option>
                <option value="TEAM_USERS">Team users</option>
              </select>
            </div>
            <button onClick={handleCreate} className="bg-primary hover:bg-primary/90 text-white font-medium py-2 px-4 rounded-lg text-sm transition-colors">
              Create
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {data?.map((a: Announcement) => (
          <div key={a.id} className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-4 flex items-center gap-4">
            <div className="flex-1">
              <p className="font-medium text-white text-sm">{a.title}</p>
              <p className="text-[#94A3B8] text-xs mt-0.5">{a.target} · {a.type}</p>
            </div>
            <span className={`text-xs px-2 py-0.5 rounded ${a.isActive ? 'bg-green-500/10 text-green-400' : 'bg-[#2D2D4E] text-[#94A3B8]'}`}>
              {a.isActive ? 'Active' : 'Inactive'}
            </span>
            <button onClick={() => handleToggle(a)} className="text-xs text-[#94A3B8] hover:text-white transition-colors">
              {a.isActive ? 'Deactivate' : 'Activate'}
            </button>
            <button onClick={() => handleDelete(a.id)} className="p-1.5 rounded hover:bg-[#1E1E3A] text-[#94A3B8] hover:text-red-400 transition-colors" aria-label="Delete">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {!data?.length && <p className="text-center py-12 text-[#94A3B8] text-sm">No announcements yet</p>}
      </div>
    </div>
  );
}
