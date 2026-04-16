import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Documentation' };

export default function DocsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-20">
      <h1 className="text-4xl font-bold mb-4">Documentation</h1>
      <p className="text-text-secondary text-lg mb-12">Everything you need to get started with Codexa.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { title: 'Getting Started', desc: 'Create your account and run your first code review in 2 minutes.' },
          { title: 'Code Review', desc: 'Learn how to get the most out of AI-powered code analysis.' },
          { title: 'SQL Builder', desc: 'Build complex queries with natural language descriptions.' },
          { title: 'Security Scanner', desc: 'Understand OWASP findings and how to remediate them.' },
          { title: 'API Reference', desc: 'Use Codexa programmatically with your API key.' },
          { title: 'VS Code Extension', desc: 'Install and configure the Codexa VS Code extension.' },
          { title: 'Team Features', desc: 'Set up your team, invite members, and share prompts.' },
          { title: 'FAQ', desc: 'Answers to the most common questions.' },
        ].map((item) => (
          <div key={item.title} className="glass-card p-5 hover:border-primary/30 transition-all cursor-pointer">
            <h3 className="font-semibold mb-2">{item.title}</h3>
            <p className="text-text-secondary text-sm">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
