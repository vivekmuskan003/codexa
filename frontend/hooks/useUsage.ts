'use client';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/axios';

export function useUsage() {
  return useQuery({
    queryKey: ['usage'],
    queryFn: () => api.get('/api/user/usage').then((r) => r.data),
    staleTime: 60000,
  });
}
