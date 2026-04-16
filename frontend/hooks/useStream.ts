'use client';
import { useState, useCallback, useRef } from 'react';

interface StreamOptions {
  onToken?: (token: string) => void;
  onDone?: (metadata: Record<string, unknown>) => void;
  onError?: (message: string) => void;
  onProviderChange?: (provider: 'anthropic' | 'groq') => void;
}

export function useStream() {
  const [streaming, setStreaming] = useState(false);
  const [content, setContent] = useState('');
  const [provider, setProvider] = useState<'anthropic' | 'groq'>('anthropic');
  const [metadata, setMetadata] = useState<Record<string, unknown> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const stream = useCallback(
    async (url: string, body: Record<string, unknown>, options: StreamOptions = {}) => {
      setStreaming(true);
      setContent('');
      setMetadata(null);

      abortRef.current = new AbortController();

      try {
        const token = typeof window !== 'undefined' ? sessionStorage.getItem('access_token') : null;

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${url}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(body),
          credentials: 'include',
          signal: abortRef.current.signal,
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({ message: 'Request failed' }));
          options.onError?.(err.message || 'Request failed');
          setStreaming(false);
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) { setStreaming(false); return; }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.slice(6).trim();
            if (!data) continue;

            try {
              const parsed = JSON.parse(data);

              if (parsed.type === 'token') {
                setContent((prev) => prev + parsed.content);
                options.onToken?.(parsed.content);
              } else if (parsed.type === 'done') {
                setMetadata(parsed.metadata);
                if (parsed.metadata?.provider) {
                  setProvider(parsed.metadata.provider as 'anthropic' | 'groq');
                }
                options.onDone?.(parsed.metadata);
              } else if (parsed.type === 'error') {
                options.onError?.(parsed.message);
              } else if (parsed.type === 'provider') {
                setProvider(parsed.provider);
                options.onProviderChange?.(parsed.provider);
              }
            } catch {}
          }
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          options.onError?.('Connection error. Please try again.');
        }
      } finally {
        setStreaming(false);
      }
    },
    []
  );

  const abort = useCallback(() => {
    abortRef.current?.abort();
    setStreaming(false);
  }, []);

  return { stream, streaming, content, provider, metadata, abort };
}
