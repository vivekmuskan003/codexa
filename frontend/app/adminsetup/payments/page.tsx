'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { IndianRupee, TrendingUp, CheckCircle, XCircle, Clock, ExternalLink } from 'lucide-react';
import adminApi from '@/lib/adminApi';
import { formatDate } from '@/lib/utils';
import { AdminGuard } from '@/components/admin/AdminGuard';

interface Payment {
  id: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  plan: string;
  amountINR: number;
  status: string;
  createdAt: string;
  user: { name: string | null; email: string; plan: string };
}

const STATUS_CONFIG: Record<string, { icon: React.ReactNode; label: string; cls: string }> = {
  paid:    { icon: <CheckCircle size={12} />, label: 'Paid',    cls: 'bg-green-500/15 text-green-400' },
  failed:  { icon: <XCircle size={12} />,    label: 'Failed',  cls: 'bg-red-500/15 text-red-400' },
  created: { icon: <Clock size={12} />,      label: 'Pending', cls: 'bg-yellow-500/15 text-yellow-400' },
};

export default function AdminPaymentsPage() {
  return <AdminGuard><PaymentsContent /></AdminGuard>;
}

function PaymentsContent() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-payments', status, page],
    queryFn: () => adminApi.get(`/api/admin/payments?status=${status}&page=${page}`).then((r) => r.data),
  });

  const payments: Payment[] = data?.payments || [];
  const revenue = data?.revenue;

  const formatINR = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Payments</h1>
        <p className="text-[#94A3B8] text-sm mt-0.5">All Razorpay transactions</p>
      </div>

      {/* Revenue summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <IndianRupee size={14} className="text-green-400" />
            <span className="text-xs text-[#94A3B8]">Total Revenue</span>
          </div>
          <p className="text-2xl font-bold text-white">
            {revenue ? formatINR(revenue._sum?.amountINR || 0) : '₹0'}
          </p>
          <p className="text-xs text-[#94A3B8] mt-0.5">from successful payments</p>
        </div>
        <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={14} className="text-indigo-400" />
            <span className="text-xs text-[#94A3B8]">Successful Payments</span>
          </div>
          <p className="text-2xl font-bold text-white">{revenue?._count?.id || 0}</p>
          <p className="text-xs text-[#94A3B8] mt-0.5">total transactions</p>
        </div>
        <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <IndianRupee size={14} className="text-yellow-400" />
            <span className="text-xs text-[#94A3B8]">Avg Transaction</span>
          </div>
          <p className="text-2xl font-bold text-white">
            {revenue?._count?.id ? formatINR(Math.round((revenue._sum?.amountINR || 0) / revenue._count.id)) : '₹0'}
          </p>
          <p className="text-xs text-[#94A3B8] mt-0.5">per payment</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {[
          { value: '', label: 'All' },
          { value: 'paid', label: 'Paid' },
          { value: 'created', label: 'Pending' },
          { value: 'failed', label: 'Failed' },
        ].map((f) => (
          <button key={f.value} onClick={() => { setStatus(f.value); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${status === f.value ? 'bg-indigo-500 text-white' : 'bg-[#1A1A2E] text-[#94A3B8] hover:text-white border border-[#2D2D4E]'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-[#94A3B8] text-sm">Loading...</div>
        ) : payments.length === 0 ? (
          <div className="p-12 text-center">
            <IndianRupee size={32} className="mx-auto mb-3 text-[#2D2D4E]" />
            <p className="text-[#94A3B8] text-sm">No payments yet</p>
            <p className="text-[#64748B] text-xs mt-1">Payments will appear here once users upgrade</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#1E1E3A]">
                  {['User', 'Plan', 'Amount', 'Status', 'Payment ID', 'Date', 'Razorpay'].map((h) => (
                    <th key={h} className="text-left p-3 text-xs font-semibold text-[#94A3B8]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => {
                  const sc = STATUS_CONFIG[p.status] || STATUS_CONFIG.created;
                  return (
                    <tr key={p.id} className="border-b border-[#1E1E3A] hover:bg-[#1A1A2E] transition-colors">
                      <td className="p-3">
                        <p className="text-sm text-white font-medium">{p.user.name || '—'}</p>
                        <p className="text-xs text-[#94A3B8]">{p.user.email}</p>
                      </td>
                      <td className="p-3">
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${p.plan === 'PRO' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-purple-500/20 text-purple-400'}`}>
                          {p.plan}
                        </span>
                      </td>
                      <td className="p-3 text-sm font-semibold text-white">{formatINR(p.amountINR)}</td>
                      <td className="p-3">
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${sc.cls}`}>
                          {sc.icon} {sc.label}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-[#94A3B8] font-mono">
                        {p.razorpayPaymentId ? p.razorpayPaymentId.slice(0, 16) + '...' : '—'}
                      </td>
                      <td className="p-3 text-xs text-[#94A3B8]">{formatDate(p.createdAt)}</td>
                      <td className="p-3">
                        {p.razorpayPaymentId && (
                          <a href={`https://dashboard.razorpay.com/app/payments/${p.razorpayPaymentId}`}
                            target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:underline">
                            View <ExternalLink size={10} />
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {data?.total > 50 && (
        <div className="flex items-center justify-between text-sm text-[#94A3B8]">
          <span>{data.total} total payments</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="px-3 py-1.5 bg-[#1A1A2E] border border-[#2D2D4E] rounded text-white disabled:opacity-40 text-xs">Prev</button>
            <span className="px-3 py-1.5 text-xs">Page {page}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={page * 50 >= (data?.total || 0)}
              className="px-3 py-1.5 bg-[#1A1A2E] border border-[#2D2D4E] rounded text-white disabled:opacity-40 text-xs">Next</button>
          </div>
        </div>
      )}

      {/* Bank/Razorpay settings info */}
      <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-5">
        <h2 className="font-semibold text-white text-sm mb-3">Payment Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-[#1A1A2E] rounded-lg border border-[#2D2D4E]">
            <p className="text-xs font-semibold text-[#94A3B8] mb-2 uppercase tracking-wide">Razorpay Mode</p>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.startsWith('rzp_live') ? 'bg-green-400' : 'bg-yellow-400'}`} />
              <span className="text-sm text-white font-medium">
                {process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.startsWith('rzp_live') ? 'Live Mode' : 'Test Mode'}
              </span>
            </div>
            <p className="text-xs text-[#94A3B8] mt-2">
              To go live: add bank account at razorpay.com → Settings → Bank Account, then update RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env
            </p>
          </div>
          <div className="p-4 bg-[#1A1A2E] rounded-lg border border-[#2D2D4E]">
            <p className="text-xs font-semibold text-[#94A3B8] mb-2 uppercase tracking-wide">Settlement</p>
            <p className="text-sm text-white font-medium">T+2 days</p>
            <p className="text-xs text-[#94A3B8] mt-2">
              Money settles to your linked bank account within 2 business days. Razorpay charges 2% per transaction.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
