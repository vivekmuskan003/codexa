import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // SiteSettings
  const existing = await prisma.siteSettings.findFirst();
  if (!existing) {
    await prisma.siteSettings.create({
      data: {
        maintenanceMode: false,
        allowNewSignups: true,
        freeRequestLimit: 50,
        proRequestLimit: 0,
        defaultAiModel: 'claude-haiku-4-5-20251001',
        defaultAiProvider: 'anthropic',
        maxInputTokens: 8000,
        stripeMode: 'test',
        announcementActive: false,
      },
    });
    console.log('Created SiteSettings');
  }

  // AdminUser
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@codexa.dev';
  const adminHash = process.env.ADMIN_PASSWORD_HASH || '';
  const existingAdmin = await prisma.adminUser.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin && adminHash) {
    await prisma.adminUser.create({
      data: {
        email: adminEmail,
        passwordHash: adminHash,
        name: 'Super Admin',
        isSuperAdmin: true,
        isActive: true,
      },
    });
    console.log('Created AdminUser:', adminEmail);
  }

  // Blog posts
  const posts = [
    {
      slug: '5-ways-ai-is-changing-debugging',
      title: '5 Ways AI is Changing How Developers Debug Code',
      excerpt: 'Discover how AI-powered tools are transforming the debugging process for modern developers.',
      content: `# 5 Ways AI is Changing How Developers Debug Code\n\nDebugging has always been one of the most time-consuming parts of software development. With AI, that's changing fast.\n\n## 1. Instant Error Explanation\n\nInstead of spending 30 minutes reading stack traces, AI can explain exactly what went wrong in plain English — and why.\n\n## 2. Root Cause Analysis\n\nAI doesn't just tell you what broke. It traces back to the root cause, saving hours of investigation.\n\n## 3. Suggested Fixes\n\nModern AI tools provide working code fixes, not just hints. You can apply them with one click.\n\n## 4. Pattern Recognition\n\nAI recognizes common bug patterns across millions of codebases, catching issues you might miss.\n\n## 5. Learning While Debugging\n\nEvery AI explanation is a mini lesson. Developers learn why bugs happen, not just how to fix them.\n\n---\n\nReady to debug smarter? Try Codexa's Error Explainer today.`,
      authorName: 'Codexa Team',
      tags: ['debugging', 'ai', 'developer-tools'],
      published: true,
      publishedAt: new Date(),
    },
    {
      slug: 'shared-prompts-library-for-teams',
      title: 'Why Your Team Needs a Shared Prompts Library',
      excerpt: 'Learn how a shared prompts library can standardize AI usage across your engineering team.',
      content: `# Why Your Team Needs a Shared Prompts Library\n\nWhen every developer uses AI differently, you get inconsistent results. A shared prompts library fixes that.\n\n## The Problem with Individual AI Usage\n\nEvery developer has their own way of prompting AI tools. This leads to wildly different output quality across the team.\n\n## What a Shared Library Solves\n\n- **Consistency**: Everyone uses the same battle-tested prompts\n- **Knowledge sharing**: Senior devs encode their expertise into prompts\n- **Onboarding**: New team members get up to speed faster\n- **Quality**: Prompts improve over time as the team refines them\n\n## How to Build One\n\n1. Start with your most common tasks (code review, test writing, documentation)\n2. Have senior engineers write the initial prompts\n3. Track which prompts get the best results\n4. Iterate and improve based on team feedback\n\n---\n\nCodxa's Team plan includes a built-in shared prompts library. Try it free.`,
      authorName: 'Codexa Team',
      tags: ['teams', 'productivity', 'ai'],
      published: true,
      publishedAt: new Date(),
    },
    {
      slug: 'migrate-rest-to-graphql',
      title: 'How to Migrate Your REST API to GraphQL in 10 Minutes',
      excerpt: 'A practical guide to migrating from REST to GraphQL using AI-assisted code migration.',
      content: `# How to Migrate Your REST API to GraphQL in 10 Minutes\n\nMigrating from REST to GraphQL sounds daunting. With AI assistance, it's surprisingly fast.\n\n## Why Migrate to GraphQL?\n\n- Eliminate over-fetching and under-fetching\n- Single endpoint for all data needs\n- Strong typing with schema validation\n- Better developer experience with introspection\n\n## The Migration Process\n\n### Step 1: Analyze Your REST Endpoints\n\nList all your current REST endpoints and their response shapes.\n\n### Step 2: Design Your GraphQL Schema\n\nConvert your REST resources to GraphQL types. Each resource becomes a type, each endpoint becomes a query or mutation.\n\n### Step 3: Use AI to Convert Your Code\n\nPaste your Express route handlers into Codexa's Stack Migrator, select REST → GraphQL, and let AI do the heavy lifting.\n\n### Step 4: Review and Refine\n\nAI handles 80% of the migration. Review the output, handle edge cases, and test thoroughly.\n\n## Common Pitfalls\n\n- Authentication middleware needs updating\n- File uploads require special handling in GraphQL\n- Pagination patterns differ between REST and GraphQL\n\n---\n\nTry Codexa's Stack Migrator to automate your next migration.`,
      authorName: 'Codexa Team',
      tags: ['graphql', 'rest', 'migration', 'tutorial'],
      published: true,
      publishedAt: new Date(),
    },
  ];

  for (const post of posts) {
    const exists = await prisma.blogPost.findUnique({ where: { slug: post.slug } });
    if (!exists) {
      await prisma.blogPost.create({ data: post });
      console.log('Created blog post:', post.title);
    }
  }

  // Announcement
  const existingAnnouncement = await prisma.announcement.findFirst();
  if (!existingAnnouncement) {
    await prisma.announcement.create({
      data: {
        title: 'Welcome to Codexa!',
        body: 'Thanks for joining. Get started with a free code review.',
        type: 'SUCCESS',
        target: 'ALL',
        isActive: true,
        isDismissible: true,
      },
    });
    console.log('Created Announcement');
  }

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
