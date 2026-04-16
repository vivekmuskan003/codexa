'use client';
import { Bell } from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { usePreferencesStore } from '@/store/preferencesStore';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import Link from 'next/link';

interface TopbarProps { title?: string; }

export function Topbar({ title }: TopbarProps) {
  const { user } = useUserStore();
  const { sidebarCollapsed } = usePreferencesStore();
  const isUnlimited = user?.plan !== 'FREE';
  const pct = isUnlimited ? 0 : Math.min(((user?.requestsUsed || 0) / (user?.requestsLimit || 50)) * 100, 100);

  return (
    <header
      className="fixed top-0 right-0 h-14 flex items-center justify-between px-5 z-30 transition-all duration-200"
      style={{
        left: sidebarCollapsed ? 60 : 232,
        background: 'var(--card)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <h1 className="text-sm font-semibold" style={{ color: 'var(--text-1)' }}>{title}</h1>

      <div className="flex items-center gap-3">
        {/* Usage pill */}
        {user && (
          <div className="hidden md:flex items-center gap-2">
            {isUnlimited ? (
              <span className="badge badge-success text-xs">∞ Unlimited</span>
            ) : (
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
                  <div className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, background: pct > 80 ? 'var(--danger)' : 'var(--primary)' }} />
                </div>
                <span className="text-xs" style={{ color: 'var(--text-3)' }}>
                  {user.requestsUsed}/{user.requestsLimit}
                </span>
              </div>
            )}
          </div>
        )}

        <ThemeToggle />

        <button className="relative p-1.5 rounded-lg transition-colors btn-ghost" aria-label="Notifications">
          <Bell size={16} />
        </button>

        <Link href="/settings" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="w-7 h-7 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-xs">
            {user?.name?.[0]?.toUpperCase() || '?'}
          </div>
        </Link>
      </div>
    </header>
  );
}
