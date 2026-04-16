'use client';
import { cn } from '@/lib/utils';

interface UsageMeterProps {
  used: number;
  limit: number;
  plan: string;
  className?: string;
}

export function UsageMeter({ used, limit, plan, className }: UsageMeterProps) {
  const isUnlimited = plan === 'PRO' || plan === 'TEAM';
  const pct = isUnlimited ? 0 : Math.min((used / limit) * 100, 100);
  const color = pct > 90 ? 'bg-danger' : pct > 70 ? 'bg-warning' : 'bg-primary';

  if (isUnlimited) {
    return (
      <div className={cn('flex items-center gap-2 text-sm', className)}>
        <span className="text-success font-medium">∞ Unlimited</span>
        <span className="text-text-secondary capitalize">{plan.toLowerCase()}</span>
      </div>
    );
  }

  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex justify-between text-xs text-text-secondary">
        <span>{used} / {limit} requests</span>
        <span>{Math.round(pct)}%</span>
      </div>
      <div className="h-1.5 bg-border rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
