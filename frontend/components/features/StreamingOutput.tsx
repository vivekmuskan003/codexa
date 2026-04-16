'use client';
import { useEffect, useRef } from 'react';
import { AiProviderBadge } from '@/components/shared/AiProviderBadge';
import { Loader2 } from 'lucide-react';

interface StreamingOutputProps {
  content: string;
  streaming: boolean;
  provider: 'anthropic' | 'groq';
  className?: string;
}

export function StreamingOutput({ content, streaming, provider, className }: StreamingOutputProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [content]);

  return (
    <div className={`relative ${className || ''}`}>
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        {streaming && <Loader2 size={14} className="animate-spin text-primary" />}
        <AiProviderBadge provider={provider} />
      </div>
      <pre className="font-mono text-sm text-text-primary whitespace-pre-wrap break-words p-4 min-h-[200px]">
        {content}
        {streaming && <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-0.5" />}
      </pre>
      <div ref={endRef} />
    </div>
  );
}
