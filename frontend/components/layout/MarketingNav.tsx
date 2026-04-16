'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Menu, X, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ThemeToggle } from '@/components/shared/ThemeToggle';

export function MarketingNav() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md"
      style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center h-14 gap-8">

          {/* Logo — fixed left */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-indigo-500 flex items-center justify-center">
              <Zap size={14} className="text-white" />
            </div>
            <span className="font-bold text-base gradient-text">Codexa</span>
          </Link>

          {/* Center nav links */}
          <div className="hidden md:flex items-center gap-6 flex-1">
            {['Features', 'Pricing', 'Docs', 'Blog'].map((item) => (
              <Link key={item} href={`/${item.toLowerCase()}`}
                className="text-sm font-medium transition-colors hover:opacity-80"
                style={{ color: 'var(--text-2)' }}>
                {item}
              </Link>
            ))}
          </div>

          {/* Right actions */}
          <div className="hidden md:flex items-center gap-2 ml-auto">
            <ThemeToggle />
            <Link href="/login" className="btn-secondary text-sm px-4 py-1.5">Log in</Link>
            <Link href="/signup" className="btn-primary text-sm px-4 py-1.5">Start free</Link>
          </div>

          {/* Mobile */}
          <div className="flex items-center gap-2 ml-auto md:hidden">
            <ThemeToggle />
            <button className="btn-ghost p-1.5 rounded-lg" onClick={() => setOpen(!open)} aria-label="Toggle menu">
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} className="md:hidden overflow-hidden"
            style={{ borderTop: '1px solid var(--border)', background: 'var(--card)' }}>
            <div className="px-4 py-3 space-y-1">
              {['Features', 'Pricing', 'Docs', 'Blog'].map((item) => (
                <Link key={item} href={`/${item.toLowerCase()}`}
                  className="block py-2 text-sm font-medium" style={{ color: 'var(--text-2)' }}
                  onClick={() => setOpen(false)}>
                  {item}
                </Link>
              ))}
              <div className="flex gap-2 pt-2">
                <Link href="/login" className="btn-secondary flex-1 text-center text-sm py-2" onClick={() => setOpen(false)}>Log in</Link>
                <Link href="/signup" className="btn-primary flex-1 text-center text-sm py-2" onClick={() => setOpen(false)}>Start free</Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
