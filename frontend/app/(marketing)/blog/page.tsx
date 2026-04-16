import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Blog' };

const posts = [
  { slug: '5-ways-ai-is-changing-debugging', title: '5 Ways AI is Changing How Developers Debug Code', excerpt: 'Discover how AI-powered tools are transforming the debugging process.', date: '2025-01-10', readTime: '5 min', tags: ['AI', 'Debugging'] },
  { slug: 'shared-prompts-library-for-teams', title: 'Why Your Team Needs a Shared Prompts Library', excerpt: 'Learn how a shared prompts library can standardize AI usage across your team.', date: '2025-01-08', readTime: '4 min', tags: ['Teams', 'Productivity'] },
  { slug: 'migrate-rest-to-graphql', title: 'How to Migrate Your REST API to GraphQL in 10 Minutes', excerpt: 'A practical guide to migrating from REST to GraphQL using AI assistance.', date: '2025-01-05', readTime: '6 min', tags: ['GraphQL', 'Tutorial'] },
];

export default function BlogPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-20">
      <h1 className="text-4xl font-bold mb-4">Blog</h1>
      <p className="text-text-secondary text-lg mb-12">Dev tips, product updates, and AI insights.</p>

      <div className="space-y-6">
        {posts.map((post) => (
          <Link key={post.slug} href={`/blog/${post.slug}`} className="glass-card p-6 block hover:border-primary/30 transition-all">
            <div className="flex items-center gap-2 mb-3">
              {post.tags.map((tag) => (
                <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{tag}</span>
              ))}
              <span className="text-xs text-text-secondary ml-auto">{post.readTime} read</span>
            </div>
            <h2 className="text-xl font-bold mb-2">{post.title}</h2>
            <p className="text-text-secondary text-sm">{post.excerpt}</p>
            <p className="text-xs text-text-secondary mt-3">{post.date}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
