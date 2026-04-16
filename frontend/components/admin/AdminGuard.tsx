'use client';
import { useEffect, useState } from 'react';
import adminApi from '@/lib/adminApi';

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    adminApi.get('/api/admin/me')
      .then(() => setOk(true))
      .catch(() => {
        setOk(false);
        // Use setTimeout to ensure router is initialized
        setTimeout(() => { window.location.replace('/adminsetup'); }, 0);
      });
  }, []);

  if (ok === null) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!ok) return null;

  return <>{children}</>;
}
