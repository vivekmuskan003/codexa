'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard, Users, CreditCard, BarChart2,
  MessageSquare, Settings, FileText, Megaphone, LogOut, Shield, IndianRupee
} from 'lucide-react';
import { cn } from '@/lib/utils';

const adminNav = [
  { label: 'Dashboard',     href: '/adminsetup/dashboard',     icon: LayoutDashboard },
  { label: 'Users',         href: '/adminsetup/users',         icon: Users },
  { label: 'Payments',      href: '/adminsetup/payments',      icon: IndianRupee },
  { label: 'Subscriptions', href: '/adminsetup/subscriptions', icon: CreditCard },
  { label: 'AI Usage',      href: '/adminsetup/ai-usage',      icon: BarChart2 },
  { label: 'Feedback',      href: '/adminsetup/feedback',      icon: MessageSquare },
  { label: 'Announcements', href: '/adminsetup/announcements', icon: Megaphone },
  { label: 'Logs',          href: '/adminsetup/logs',          icon: FileText },
  { label: 'Settings',      href: '/adminsetup/settings',      icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Login page — render without sidebar
  if (pathname === '/adminsetup') {
    return <>{children}</>;
  }

  // Dashboard pages — render sidebar + content
  // Auth is verified per-page via the AdminGuard component
  return (
    <div className="min-h-screen bg-[#080810] flex">
      <aside className="w-56 bg-[#0F0F1A] border-r border-[#1E1E3A] flex flex-col fixed h-full z-10">
        <div className="p-4 border-b border-[#1E1E3A]">
          <div className="flex items-center gap-2">
            <Shield size={18} className="text-indigo-400" />
            <span className="font-bold text-sm text-indigo-400">Codexa Admin</span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {adminNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link key={item.href} href={item.href}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors',
                  isActive
                    ? 'bg-indigo-500/15 text-indigo-400 font-medium'
                    : 'text-[#94A3B8] hover:text-white hover:bg-[#1A1A2E]'
                )}>
                <Icon size={15} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#1E1E3A]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-white">Admin</p>
              <p className="text-xs text-[#94A3B8]">Super Admin</p>
            </div>
            <form action="/api/admin/logout-action" method="POST">
              <button type="submit"
                className="p-1.5 rounded hover:bg-[#1E1E3A] text-[#94A3B8] hover:text-red-400 transition-colors"
                aria-label="Logout">
                <LogOut size={14} />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="ml-56 flex-1 min-h-screen">
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
