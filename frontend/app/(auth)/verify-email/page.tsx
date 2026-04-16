'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import api from '@/lib/axios';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) { setStatus('error'); setMessage('No verification token found.'); return; }
    api.get(`/api/auth/verify-email?token=${token}`)
      .then(() => { setStatus('success'); setTimeout(() => router.push('/login'), 3000); })
      .catch((err) => { setStatus('error'); setMessage(err.response?.data?.message || 'Invalid or expired link.'); });
  }, [token, router]);

  return (
    <div className="glass-card p-8 text-center">
      {status === 'loading' && <><Loader2 size={40} className="animate-spin text-primary mx-auto mb-4" /><h1 className="text-xl font-bold mb-2">Verifying...</h1></>}
      {status === 'success' && <><CheckCircle size={40} className="text-success mx-auto mb-4" /><h1 className="text-xl font-bold mb-2">Email verified!</h1><p className="text-text-secondary text-sm mb-4">Redirecting to login...</p><Link href="/login" className="btn-primary inline-block text-sm">Go to login →</Link></>}
      {status === 'error' && <><XCircle size={40} className="text-danger mx-auto mb-4" /><h1 className="text-xl font-bold mb-2">Verification failed</h1><p className="text-text-secondary text-sm mb-4">{message}</p><Link href="/signup" className="btn-primary inline-block text-sm">Sign up again</Link></>}
    </div>
  );
}

export default function VerifyEmailPage() {
  return <Suspense fallback={<div className="glass-card p-8 text-center"><Loader2 size={24} className="animate-spin text-primary mx-auto" /></div>}><VerifyEmailContent /></Suspense>;
}
