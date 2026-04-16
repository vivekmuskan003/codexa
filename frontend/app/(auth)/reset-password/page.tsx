'use client';
import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import api from '@/lib/axios';

const schema = z.object({
  password: z.string().min(8, 'At least 8 characters').regex(/[A-Z]/, 'Must contain uppercase').regex(/[0-9]/, 'Must contain a number'),
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, { message: "Passwords don't match", path: ['confirm'] });

type FormData = z.infer<typeof schema>;

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    if (!token) { toast.error('Invalid reset link'); return; }
    setLoading(true);
    try {
      await api.post('/api/auth/reset-password', { token, password: data.password });
      setDone(true);
      setTimeout(() => router.push('/login'), 3000);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e.response?.data?.message || 'Reset failed. The link may have expired.');
    } finally { setLoading(false); }
  };

  if (!token) return (
    <div className="glass-card p-8 text-center">
      <p className="text-danger mb-4">Invalid reset link.</p>
      <Link href="/forgot-password" className="btn-primary inline-block text-sm">Request a new link</Link>
    </div>
  );

  if (done) return (
    <div className="glass-card p-8 text-center">
      <CheckCircle size={40} className="text-success mx-auto mb-4" />
      <h1 className="text-xl font-bold mb-2">Password reset!</h1>
      <p className="text-text-secondary text-sm mb-4">Redirecting to login...</p>
      <Link href="/login" className="btn-primary inline-block text-sm">Go to login →</Link>
    </div>
  );

  return (
    <div className="glass-card p-8">
      <h1 className="text-2xl font-bold mb-2">Set new password</h1>
      <p className="text-text-secondary text-sm mb-6">Choose a strong password.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="password" className="block text-sm font-medium mb-1.5">New password</label>
          <div className="relative">
            <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
              className="input-field pr-10" placeholder="Min 8 chars, 1 uppercase, 1 number" {...register('password')} />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-label="Toggle">
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && <p className="text-danger text-xs mt-1">{errors.password.message}</p>}
        </div>
        <div>
          <label htmlFor="confirm" className="block text-sm font-medium mb-1.5">Confirm password</label>
          <input id="confirm" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
            className="input-field" {...register('confirm')} />
          {errors.confirm && <p className="text-danger text-xs mt-1">{errors.confirm.message}</p>}
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading && <Loader2 size={16} className="animate-spin" />} Reset password
        </button>
      </form>
      <p className="text-center text-sm text-text-secondary mt-4">
        <Link href="/login" className="text-primary hover:underline">Back to login</Link>
      </p>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="glass-card p-8 text-center"><Loader2 size={24} className="animate-spin text-primary mx-auto" /></div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
