'use client';
import { useEffect } from 'react';

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center text-center p-4">
      <div>
        <p className="text-6xl mb-4">⚠️</p>
        <h1 className="text-2xl font-bold mb-2">Something went wrong</h1>
        <p className="text-text-secondary mb-6">{error.message || 'An unexpected error occurred'}</p>
        <button onClick={reset} className="btn-primary">Try again</button>
      </div>
    </div>
  );
}
