import axios from 'axios';

// All admin calls go through Next.js /api/admin/* proxy (same-origin, cookies work)
const adminApi = axios.create({
  baseURL: typeof window !== 'undefined' ? window.location.origin : '',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

export default adminApi;

// No-ops kept for import compatibility
export const getAdminToken = () => null;
export const setAdminToken = (_t: string) => {};
export const clearAdminToken = () => {};
