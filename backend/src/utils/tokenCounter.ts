// Approximate token counting (4 chars ≈ 1 token)
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function estimateCost(
  provider: 'anthropic' | 'groq',
  inputTokens: number,
  outputTokens: number
): number {
  const rates = {
    anthropic: { input: 0.25, output: 1.25 },
    groq: { input: 0.59, output: 0.79 },
  };
  const rate = rates[provider];
  return (inputTokens * rate.input + outputTokens * rate.output) / 1_000_000;
}
