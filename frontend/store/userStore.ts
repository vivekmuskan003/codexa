import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const TOKEN_KEY = 'codexa_access_token';

function saveToken(token: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem('access_token', token); // keep for axios interceptor
  }
}

function clearToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem('access_token');
  }
}

function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  // Restore sessionStorage from localStorage on page load
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) sessionStorage.setItem('access_token', token);
  return token;
}

interface User {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  plan: 'FREE' | 'PRO' | 'TEAM';
  role: string;
  requestsUsed: number;
  requestsLimit: number;
  onboardingComplete: boolean;
  teamId: string | null;
}

interface UserStore {
  user: User | null;
  accessToken: string | null;
  setUser: (user: User) => void;
  setAccessToken: (token: string) => void;
  updateUser: (updates: Partial<User>) => void;
  logout: () => void;
}

export const useUserStore = create<UserStore>()(
  persist(
    (set) => ({
      user: null,
      accessToken: getStoredToken(),
      setUser: (user) => set({ user }),
      setAccessToken: (token) => {
        saveToken(token);
        set({ accessToken: token });
      },
      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),
      logout: () => {
        clearToken();
        set({ user: null, accessToken: null });
      },
    }),
    {
      name: 'codexa-user',
      // Persist both user and token
      partialize: (state) => ({ user: state.user }),
    }
  )
);
