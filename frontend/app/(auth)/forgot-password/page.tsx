'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/axios';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/api/auth/forgot-password', { email });
      setSent(true);
    } catch {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="glass-card p-8 text-center">
        <div className="text-4xl mb-4">📧</div>
        <h1 className="text-xl font-bold mb-2">Check your email</h1>
        <p className="text-text-secondary mb-6">If an account exists for {email}, we sent a reset link.</p>
        <Link href="/login" className="text-primary hover:underline text-sm">Back to login</Link>
      </div>
    );
  }

  return (
    <div className="glass-card p-8">
      <h1 className="text-2xl font-bold mb-2">Reset password</h1>
      <p className="text-text-secondary mb-6">Enter your email and we&apos;ll send a reset link.</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium mb-1.5">Email</label>
          <input id="email" type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading && <Loader2 size={16} className="animate-spin" />}
          Send reset link
        </button>
      </form>
      <p className="text-center text-sm text-text-secondary mt-4">
        <Link href="/login" className="text-primary hover:underline">Back to login</Link>
      </p>
    </div>
  );
}
