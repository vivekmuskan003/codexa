'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Code2, FileText, Bug, ArrowLeftRight,
  TestTube, Database, Shield, History, Users, Settings,
  CreditCard, LogOut, ChevronLeft, ChevronRight, Zap, Github, Mail
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { usePreferencesStore } from '@/store/preferencesStore';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';

const NAV = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { type: 'section', label: 'AI Tools' },
  { label: 'Code Review',      href: '/code-review',      icon: Code2,          plan: null },
  { label: 'Doc Generator',    href: '/doc-generator',    icon: FileText,       plan: null },
  { label: 'Error Explainer',  href: '/error-explainer',  icon: Bug,            plan: null },
  { label: 'Stack Migrator',   href: '/stack-migrator',   icon: ArrowLeftRight, plan: 'PRO' },
  { label: 'Test Writer',      href: '/test-writer',      icon: TestTube,       plan: null },
  { label: 'SQL Builder',      href: '/sql-builder',      icon: Database,       plan: null },
  { label: 'Security Scanner', href: '/security-scanner', icon: Shield,         plan: 'PRO' },
  { type: 'section', label: 'AI Agents' },
  { label: 'GitHub Agent',     href: '/github-agent',     icon: Github,         plan: 'PRO' },
  { label: 'Gmail Agent',      href: '/gmail-agent',      icon: Mail,           plan: 'PRO' },
  { type: 'section', label: 'Workspace' },
  { label: 'History', href: '/history', icon: History, plan: null },
  { label: 'Team',    href: '/team',    icon: Users,   plan: 'TEAM' },
  { type: 'section', label: 'Account' },
  { label: 'Settings', href: '/settings', icon: Settings,   plan: null },
  { label: 'Billing',  href: '/billing',  icon: CreditCard, plan: null },
];

const PLAN_BADGE: Record<string, string> = {
  PRO:  'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20',
  TEAM: 'bg-purple-500/15 text-purple-400 border border-purple-500/20',
};

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useUserStore();
  const { sidebarCollapsed, setSidebarCollapsed } = usePreferencesStore();
  const router = useRouter();

  const canAccess = (plan: string | null) => {
    if (!plan) return true;
    if (plan === 'PRO') return user?.plan === 'PRO' || user?.plan === 'TEAM';
    if (plan === 'TEAM') return user?.plan === 'TEAM';
    return false;
  };

  const handleLogout = async () => {
    await api.delete('/api/auth/logout').catch(() => {});
    logout();
    router.push('/login');
  };

  return (
    <motion.aside
      animate={{ width: sidebarCollapsed ? 60 : 232 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className="fixed left-0 top-0 h-full flex flex-col z-40 overflow-hidden"
      style={{ background: 'var(--card)', borderRight: '1px solid var(--border)' }}
    >
      {/* Logo */}
      <div className="flex items-center justify-between px-3 h-14 shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
        <AnimatePresence>
          {!sidebarCollapsed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex items-center gap-2 overflow-hidden">
              <div className="w-7 h-7 rounded-lg bg-indigo-500 flex items-center justify-center shrink-0">
                <Zap size={14} className="text-white" />
              </div>
              <span className="font-bold text-base gradient-text whitespace-nowrap">Codexa</span>
            </motion.div>
          )}
        </AnimatePresence>
        {sidebarCollapsed && (
          <div className="w-7 h-7 rounded-lg bg-indigo-500 flex items-center justify-center mx-auto">
            <Zap size={14} className="text-white" />
          </div>
        )}
        {!sidebarCollapsed && (
          <button onClick={() => setSidebarCollapsed(true)}
            className="btn-ghost p-1.5 rounded-md ml-1 shrink-0" aria-label="Collapse sidebar">
            <ChevronLeft size={15} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
        {NAV.map((item, i) => {
          if (item.type === 'section') {
            return !sidebarCollapsed ? (
              <p key={i} className="nav-section">{item.label}</p>
            ) : (
              <div key={i} className="my-1 mx-2" style={{ borderTop: '1px solid var(--border)' }} />
            );
          }

          const Icon = item.icon!;
          const active = pathname === item.href || pathname.startsWith(item.href + '/');
          const accessible = canAccess(item.plan ?? null);

          return (
            <Link key={item.href}
              href={accessible ? item.href! : '/billing'}
              title={sidebarCollapsed ? item.label : undefined}
              className={`nav-item ${active ? 'active' : ''} ${!accessible ? 'opacity-50' : ''}`}
            >
              <Icon size={16} className="shrink-0" />
              <AnimatePresence>
                {!sidebarCollapsed && (
                  <motion.span initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }}
                    exit={{ opacity: 0, width: 0 }} className="flex-1 truncate whitespace-nowrap">
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
              {!sidebarCollapsed && item.plan && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${PLAN_BADGE[item.plan]}`}>
                  {item.plan}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="shrink-0 p-2 space-y-1" style={{ borderTop: '1px solid var(--border)' }}>
        {/* Theme toggle */}
        {!sidebarCollapsed && (
          <div className="px-1 pb-1">
            <ThemeToggle className="w-full justify-center" />
          </div>
        )}

        {/* Expand button when collapsed */}
        {sidebarCollapsed && (
          <button onClick={() => setSidebarCollapsed(false)}
            className="nav-item w-full justify-center" aria-label="Expand sidebar">
            <ChevronRight size={15} />
          </button>
        )}

        {/* User */}
        <div className={`flex items-center gap-2 px-1 py-1 rounded-lg ${!sidebarCollapsed ? '' : 'justify-center'}`}>
          <div className="w-7 h-7 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-xs shrink-0">
            {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || '?'}
          </div>
          <AnimatePresence>
            {!sidebarCollapsed && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-1)' }}>{user?.name || 'User'}</p>
                <p className="text-[10px] capitalize" style={{ color: 'var(--text-3)' }}>{user?.plan?.toLowerCase()}</p>
              </motion.div>
            )}
          </AnimatePresence>
          {!sidebarCollapsed && (
            <button onClick={handleLogout} className="btn-ghost p-1 rounded" aria-label="Logout">
              <LogOut size={13} />
            </button>
          )}
        </div>
      </div>
    </motion.aside>
  );
}
