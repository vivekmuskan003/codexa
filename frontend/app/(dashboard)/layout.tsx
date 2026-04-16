'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { useUserStore } from '@/store/userStore';
import { usePreferencesStore } from '@/store/preferencesStore';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user } = useUserStore();
  const { sidebarCollapsed } = usePreferencesStore();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Give Zustand one tick to hydrate from localStorage
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      router.replace('/login');
    }
  }, [hydrated, user, router]);

  // Spinner while hydrating — prevents false redirect
  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <Sidebar />
      <div className="transition-all duration-200" style={{ marginLeft: sidebarCollapsed ? 60 : 232 }}>
        <Topbar />
        <main className="pt-14 min-h-screen">
          <div className="p-5 max-w-screen-2xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
