import { extractJSON } from './utils';

/**
 * Safely parse AI JSON response.
 * Handles: markdown fences, partial JSON, plain text fallback.
 */
export function parseAiJSON<T>(raw: string, fallback?: Partial<T>): T | null {
  if (!raw.trim()) return null;

  // Try direct parse first
  try {
    return JSON.parse(raw) as T;
  } catch {}

  // Try extracting JSON from markdown fences or finding { }
  try {
    const cleaned = extractJSON(raw);
    return JSON.parse(cleaned) as T;
  } catch {}

  // Return fallback if provided
  if (fallback) return fallback as T;

  return null;
}
