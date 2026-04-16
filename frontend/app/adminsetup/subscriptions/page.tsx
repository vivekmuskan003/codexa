'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import adminApi from '@/lib/adminApi';
import { formatDate } from '@/lib/utils';

interface Sub {
  id: string;
  name: string | null;
  email: string;
  plan: string;
  subscriptionStatus: string | null;
  stripeCustomerId: string | null;
  createdAt: string;
}

import { AdminGuard } from '@/components/admin/AdminGuard';

export default function AdminSubscriptionsPage() {
  return <AdminGuard><SubscriptionsContent /></AdminGuard>;
}

function SubscriptionsContent() {
  const [status, setStatus] = useState('active');

  const { data } = useQuery({
    queryKey: ['admin-subs', status],
    queryFn: () => adminApi.get(`/api/admin/subscriptions?status=${status}`).then((r) => r.data),
  });

  return (
    <div>
      <h1 className="text-xl font-bold mb-6 text-white">Subscriptions</h1>

      <div className="flex gap-2 mb-4">
        {['active', 'trialing', 'past_due', 'cancelled'].map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${status === s ? 'bg-primary text-white' : 'bg-[#1A1A2E] text-[#94A3B8] hover:text-white'}`}>
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#1E1E3A]">
              {['User', 'Plan', 'Status', 'Joined', 'Stripe'].map((h) => (
                <th key={h} className="text-left p-3 text-xs font-semibold text-[#94A3B8]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.isArray(data) && data.map((s: Sub) => (
              <tr key={s.id} className="border-b border-[#1E1E3A] hover:bg-[#1A1A2E]">
                <td className="p-3">
                  <p className="text-sm text-white">{s.name || '—'}</p>
                  <p className="text-xs text-[#94A3B8]">{s.email}</p>
                </td>
                <td className="p-3"><span className="text-xs px-2 py-0.5 rounded bg-primary/10 text-primary">{s.plan}</span></td>
                <td className="p-3"><span className="text-xs text-[#94A3B8]">{s.subscriptionStatus || '—'}</span></td>
                <td className="p-3 text-xs text-[#94A3B8]">{formatDate(s.createdAt)}</td>
                <td className="p-3">
                  {s.stripeCustomerId && (
                    <a href={`https://dashboard.stripe.com/customers/${s.stripeCustomerId}`} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
                      View →
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!data || (Array.isArray(data) && data.length === 0)) && (
          <p className="text-center py-12 text-[#94A3B8] text-sm">No subscriptions found</p>
        )}
      </div>
    </div>
  );
}
