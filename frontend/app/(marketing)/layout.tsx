import { MarketingNav } from '@/components/layout/MarketingNav';
import { Footer } from '@/components/layout/Footer';
import { ThemeApplierPublic } from '@/components/shared/ThemeApplierPublic';

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <ThemeApplierPublic />
      <MarketingNav />
      <main className="pt-14">{children}</main>
      <Footer />
    </div>
  );
}
