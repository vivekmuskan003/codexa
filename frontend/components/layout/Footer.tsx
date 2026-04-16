import Link from 'next/link';
import { Zap } from 'lucide-react';

export function Footer() {
  return (
    <footer style={{ background: 'var(--card)', borderTop: '1px solid var(--border)' }} className="mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          <div>
            <h4 className="font-semibold text-text-primary mb-3 text-sm">Product</h4>
            <ul className="space-y-2">
              {[['Features', '/features'], ['Pricing', '/pricing'], ['Docs', '/docs'], ['Blog', '/blog']].map(([label, href]) => (
                <li key={href}><Link href={href} className="text-text-secondary hover:text-text-primary text-sm transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-text-primary mb-3 text-sm">Company</h4>
            <ul className="space-y-2">
              {[['About', '#'], ['Blog', '/blog'], ['Careers', '#'], ['Contact', '#']].map(([label, href]) => (
                <li key={label}><Link href={href} className="text-text-secondary hover:text-text-primary text-sm transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-text-primary mb-3 text-sm">Legal</h4>
            <ul className="space-y-2">
              {[['Privacy Policy', '/privacy'], ['Terms of Service', '/terms'], ['Cookie Policy', '#'], ['Security', '#']].map(([label, href]) => (
                <li key={label}><Link href={href} className="text-text-secondary hover:text-text-primary text-sm transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-text-primary mb-3 text-sm">Connect</h4>
            <ul className="space-y-2">
              {[['GitHub', '#'], ['Twitter/X', '#'], ['LinkedIn', '#'], ['Discord', '#']].map(([label, href]) => (
                <li key={label}><Link href={href} className="text-text-secondary hover:text-text-primary text-sm transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-primary" />
            <span className="font-bold gradient-text">Codexa</span>
          </div>
          <p className="text-text-secondary text-sm">© 2025 Codexa. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
