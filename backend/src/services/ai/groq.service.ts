import Groq from 'groq-sdk';
import { Response } from 'express';
import { logger } from '../../utils/logger';
import { calculateCost } from '../../utils/helpers';

const client = new Groq({
  apiKey: process.env.GROQ_API_KEY || '',
  timeout: parseInt(process.env.GROQ_TIMEOUT_MS || '30000'),
});

export interface GroqStreamResult {
  content: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: number;
}

export async function streamWithGroq(
  systemPrompt: string,
  userPrompt: string,
  res: Response,
  maxTokens = 4096
): Promise<GroqStreamResult> {
  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

  let fullContent = '';
  let inputTokens = 0;
  let outputTokens = 0;

  const stream = await client.chat.completions.create({
    model,
    max_tokens: maxTokens,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    stream: true,
  });

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content || '';
    if (delta) {
      fullContent += delta;
      res.write(`data: ${JSON.stringify({ type: 'token', content: delta })}\n\n`);
    }
    if (chunk.x_groq?.usage) {
      inputTokens = chunk.x_groq.usage.prompt_tokens || 0;
      outputTokens = chunk.x_groq.usage.completion_tokens || 0;
    }
  }

  const costUsd = calculateCost('groq', inputTokens, outputTokens);

  logger.debug(`Groq: ${inputTokens} in / ${outputTokens} out tokens, $${costUsd.toFixed(6)}`);

  return {
    content: fullContent,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    costUsd,
  };
}
