'use client';
import { useState } from 'react';
import { Loader2, Lock } from 'lucide-react';

export default function AdminLoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const fd = new FormData(e.currentTarget);
    const email = fd.get('email') as string;
    const password = fd.get('password') as string;

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || 'Invalid email or password.');
        setLoading(false);
        return;
      }

      // Hard redirect — avoids all router initialization issues
      window.location.href = '/adminsetup/dashboard';
    } catch {
      setError('Connection error. Is the backend running?');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080810] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-8">
        <div className="flex items-center gap-2 mb-6">
          <Lock size={20} className="text-indigo-400" />
          <h1 className="text-lg font-bold text-white">System Access</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[#94A3B8] mb-1.5">Email</label>
            <input
              id="email" name="email" type="email"
              className="w-full bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
              required autoComplete="username"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[#94A3B8] mb-1.5">Password</label>
            <input
              id="password" name="password" type="password"
              className="w-full bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
              required autoComplete="current-password"
            />
          </div>

          {error && (
            <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}
            className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:opacity-60 text-white font-medium py-2.5 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors">
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading ? 'Verifying...' : 'Access system'}
          </button>
        </form>
      </div>
    </div>
  );
}
