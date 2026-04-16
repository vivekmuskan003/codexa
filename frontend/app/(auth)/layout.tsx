import Link from 'next/link';
import { Zap } from 'lucide-react';
import { ThemeApplierPublic } from '@/components/shared/ThemeApplierPublic';
import { ThemeToggle } from '@/components/shared/ThemeToggle';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4" style={{ background: 'var(--bg)' }}>
      <ThemeApplierPublic />
      <div className="flex items-center justify-between w-full max-w-md mb-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center">
            <Zap size={16} className="text-white" />
          </div>
          <span className="font-bold text-xl gradient-text">Codexa</span>
        </Link>
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        {children}
      </div>
    </div>
  );
}
