import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(date));
}

export function formatRelativeTime(date: string | Date): string {
  const now = new Date();
  const then = new Date(date);
  const diff = now.getTime() - then.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 7) return formatDate(date);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'just now';
}

export function formatTokens(tokens: number): string {
  if (tokens >= 1000000) return `${(tokens / 1000000).toFixed(1)}M`;
  if (tokens >= 1000) return `${(tokens / 1000).toFixed(1)}K`;
  return tokens.toString();
}

export function formatCost(cost: number): string {
  if (cost < 0.001) return '<$0.001';
  return `$${cost.toFixed(4)}`;
}

export const FEATURE_LABELS: Record<string, string> = {
  CODE_REVIEW: 'Code Review',
  DOC_GENERATOR: 'Doc Generator',
  ERROR_EXPLAINER: 'Error Explainer',
  STACK_MIGRATOR: 'Stack Migrator',
  TEST_WRITER: 'Test Writer',
  SQL_BUILDER: 'SQL Builder',
  SECURITY_SCANNER: 'Security Scanner',
  TEAM_WORKSPACE: 'Team Workspace',
};

export const FEATURE_ICONS: Record<string, string> = {
  CODE_REVIEW: '🔍',
  DOC_GENERATOR: '📝',
  ERROR_EXPLAINER: '🐛',
  STACK_MIGRATOR: '🔄',
  TEST_WRITER: '✅',
  SQL_BUILDER: '🗄️',
  SECURITY_SCANNER: '🛡️',
  TEAM_WORKSPACE: '👥',
};

export const PLAN_COLORS: Record<string, string> = {
  FREE: 'text-gray-400 bg-gray-400/10',
  PRO: 'text-primary bg-primary/10',
  TEAM: 'text-secondary bg-secondary/10',
};

export function extractJSON(raw: string): string {
  // Strip markdown code fences that AI sometimes wraps JSON in
  let cleaned = raw;
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  } else {
    const firstBrace = raw.indexOf('{');
    const lastBrace = raw.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1) {
      cleaned = raw.slice(firstBrace, lastBrace + 1);
    }
  }

  // Fix unescaped control characters inside JSON string values
  // Replace literal newlines/tabs inside strings with their escape sequences
  cleaned = cleaned.replace(
    /"((?:[^"\\]|\\.)*)"/gs,
    (match) =>
      match
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\t/g, '\\t')
  );

  return cleaned.trim();
}
