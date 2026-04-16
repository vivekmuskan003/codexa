import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    // Check sessionStorage first, fall back to localStorage
    const token = sessionStorage.getItem('access_token') || localStorage.getItem('codexa_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      // Keep sessionStorage in sync
      if (!sessionStorage.getItem('access_token') && token) {
        sessionStorage.setItem('access_token', token);
      }
    }
  }
  return config;
});

// Routes where the calling code handles errors itself — don't show a toast
const SILENT_ROUTES = [
  '/api/auth/login',
  '/api/auth/signup',
  '/api/auth/refresh',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
  '/api/auth/verify-email',
  '/api/admin/login',
];

function isSilentRoute(url?: string): boolean {
  if (!url) return false;
  return SILENT_ROUTES.some((r) => url.includes(r));
}

// Silent refresh state
let isRefreshing = false;
let failedQueue: Array<{ resolve: (v: unknown) => void; reject: (r?: unknown) => void }> = [];

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  failedQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url: string = originalRequest?.url || '';

    // --- 401 handling: try silent token refresh ---
    if (status === 401 && !originalRequest._retry && !isSilentRoute(url)) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/api/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const newToken = data.accessToken;
        sessionStorage.setItem('access_token', newToken);
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        sessionStorage.removeItem('access_token');
        // Only redirect if not already on an auth page
        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // --- Show toast only for non-silent, non-401 errors ---
    if (!isSilentRoute(url) && status !== 401) {
      const message = error.response?.data?.message || 'Something went wrong';
      if (typeof window !== 'undefined') {
        toast.error(message);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
