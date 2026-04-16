import type { Metadata } from 'next';
import { LandingClient } from './LandingClient';

export const metadata: Metadata = {
  title: 'Codexa — Your AI co-worker for everything code.',
  description: 'Code review, docs, error fixing, test generation, SQL building, security scanning — all in one AI workspace.',
};

// Fetch real stats server-side
async function getStats() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/public/stats`, {
      next: { revalidate: 60 }, // refresh every 60s
    });
    if (!res.ok) return { userCount: 0, sessionCount: 0 };
    return res.json();
  } catch {
    return { userCount: 0, sessionCount: 0 };
  }
}

async function getReviews() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/public/reviews`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function LandingPage() {
  const [stats, reviews] = await Promise.all([getStats(), getReviews()]);
  return <LandingClient userCount={stats.userCount} sessionCount={stats.sessionCount} reviews={reviews} />;
}
