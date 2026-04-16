import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-20">
      <p className="text-text-secondary text-sm mb-2">Last updated: January 14, 2025</p>
      <h1 className="text-4xl font-bold mb-8">Privacy Policy</h1>

      <div className="prose prose-invert max-w-none space-y-6 text-text-secondary">
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">1. Information We Collect</h2>
          <p>We collect information you provide directly (name, email, code snippets submitted for analysis) and information collected automatically (usage data, IP addresses, browser type).</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">2. How We Use Your Information</h2>
          <p>We use your information to provide and improve our services, process payments, send transactional emails, and ensure security. We never use your code to train AI models.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">3. Data Retention</h2>
          <p>Session data is retained until you delete it or close your account. Account data is retained for 30 days after account deletion before permanent removal.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">4. Your Rights (GDPR)</h2>
          <p>You have the right to access, correct, export, and delete your personal data. Use the Settings page to export or delete your data, or contact us at privacy@codexa.dev.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">5. Cookies</h2>
          <p>We use essential cookies for authentication and preferences. We do not use advertising cookies.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">6. Contact</h2>
          <p>For privacy questions, contact us at privacy@codexa.dev.</p>
        </section>
      </div>
    </div>
  );
}
