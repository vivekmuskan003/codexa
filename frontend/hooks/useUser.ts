'use client';
import { useUserStore } from '@/store/userStore';
import { useEffect } from 'react';
import api from '@/lib/axios';

export function useUser() {
  const { user, setUser, logout } = useUserStore();

  useEffect(() => {
    if (!user) return;
    // Refresh user data on mount
    api.get('/api/auth/me').then((res) => setUser(res.data)).catch(() => {});
  }, []);

  return { user, logout };
}
