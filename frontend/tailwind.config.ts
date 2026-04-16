import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg:        'var(--bg)',
        'bg-2':    'var(--bg-secondary)',
        card:      'var(--card)',
        border:    'var(--border)',
        primary:   { DEFAULT: 'var(--primary)', hover: 'var(--primary-hover)', soft: 'var(--primary-soft)' },
        success:   'var(--success)',
        warning:   'var(--warning)',
        danger:    'var(--danger)',
        accent:    'var(--accent)',
        't1':      'var(--text-1)',
        't2':      'var(--text-2)',
        't3':      'var(--text-3)',
        // legacy aliases so existing code doesn't break
        background:       'var(--bg)',
        'text-primary':   'var(--text-1)',
        'text-secondary': 'var(--text-2)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      borderRadius: { lg: '0.75rem', md: '0.5rem', sm: '0.375rem' },
      boxShadow: {
        card: 'var(--shadow-sm)',
        lg:   'var(--shadow)',
      },
      animation: {
        'fade-in':   'fadeIn 0.25s ease-out',
        'slide-up':  'slideUp 0.25s ease-out',
        'spin-slow': 'spin 2s linear infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' },                          to: { opacity: '1' } },
        slideUp: { from: { transform: 'translateY(8px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
