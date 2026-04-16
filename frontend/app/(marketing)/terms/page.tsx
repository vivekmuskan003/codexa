import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Terms of Service' };

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-20">
      <p className="text-text-secondary text-sm mb-2">Last updated: January 14, 2025</p>
      <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>

      <div className="space-y-6 text-text-secondary">
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">1. Acceptable Use</h2>
          <p>You may use Codexa for lawful purposes only. You may not use Codexa to generate malicious code, violate intellectual property rights, or circumvent security measures.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">2. Billing</h2>
          <p>Paid plans are billed monthly or annually. You may cancel at any time. Refunds are available within 7 days of purchase. Prices may change with 30 days notice.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">3. Termination</h2>
          <p>We may suspend or terminate accounts that violate these terms. You may close your account at any time from Settings.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">4. Limitation of Liability</h2>
          <p>Codexa is provided &ldquo;as is&rdquo;. We are not liable for any indirect, incidental, or consequential damages arising from your use of the service.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">5. Intellectual Property</h2>
          <p>You retain ownership of code you submit. By using Codexa, you grant us a limited license to process your code for the purpose of providing the service.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-text-primary mb-3">6. Contact</h2>
          <p>For legal questions, contact legal@codexa.dev.</p>
        </section>
      </div>
    </div>
  );
}
