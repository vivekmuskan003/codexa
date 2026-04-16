import crypto from 'crypto';

export function generateToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

export function generateApiKey(): string {
  return `cxa_${crypto.randomBytes(32).toString('hex')}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function maskApiKey(key: string): string {
  if (key.length < 12) return '***';
  return key.substring(0, 8) + '...' + key.substring(key.length - 4);
}

export function getClientIp(req: { headers: Record<string, string | string[] | undefined>; socket: { remoteAddress?: string } }): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    const ip = Array.isArray(forwarded) ? forwarded[0] : forwarded.split(',')[0];
    return ip.trim();
  }
  return req.socket.remoteAddress || '0.0.0.0';
}

export function calculateCost(
  provider: 'anthropic' | 'groq',
  inputTokens: number,
  outputTokens: number
): number {
  // Cost per 1M tokens
  const rates = {
    anthropic: { input: 0.25, output: 1.25 },
    groq: { input: 0.59, output: 0.79 },
  };
  const rate = rates[provider];
  return (inputTokens * rate.input + outputTokens * rate.output) / 1_000_000;
}

export function sanitizePromptInput(input: string): string {
  // Strip common prompt injection patterns
  return input
    .replace(/ignore\s+(all\s+)?previous\s+instructions?/gi, '[filtered]')
    .replace(/you\s+are\s+now\s+/gi, '[filtered]')
    .replace(/act\s+as\s+/gi, '[filtered]')
    .replace(/jailbreak/gi, '[filtered]')
    .replace(/system\s*:/gi, '[filtered]')
    .trim();
}
