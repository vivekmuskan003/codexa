'use client';
import { cn } from '@/lib/utils';

interface AiProviderBadgeProps {
  provider: 'anthropic' | 'groq';
  className?: string;
}

export function AiProviderBadge({ provider, className }: AiProviderBadgeProps) {
  const isAnthropic = provider === 'anthropic';

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium border',
        isAnthropic
          ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
          : 'bg-green-500/10 text-green-400 border-green-500/20',
        className
      )}
      title={isAnthropic ? 'Powered by Claude (Anthropic)' : 'Powered by Groq'}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', isAnthropic ? 'bg-purple-400' : 'bg-green-400')} />
      {isAnthropic ? 'Claude' : 'Groq'}
    </div>
  );
}
