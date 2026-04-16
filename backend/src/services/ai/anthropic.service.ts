import Anthropic from '@anthropic-ai/sdk';
import { Response } from 'express';
import { logger } from '../../utils/logger';
import { calculateCost } from '../../utils/helpers';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || '',
  timeout: parseInt(process.env.ANTHROPIC_TIMEOUT_MS || '30000'),
});

export interface AnthropicStreamResult {
  content: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: number;
}

export async function streamWithAnthropic(
  systemPrompt: string,
  userPrompt: string,
  res: Response,
  maxTokens = 4096
): Promise<AnthropicStreamResult> {
  const model = process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001';

  let fullContent = '';
  let inputTokens = 0;
  let outputTokens = 0;

  const stream = await client.messages.stream({
    model,
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  });

  for await (const chunk of stream) {
    if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
      const token = chunk.delta.text;
      fullContent += token;
      res.write(`data: ${JSON.stringify({ type: 'token', content: token })}\n\n`);
    }
    if (chunk.type === 'message_delta' && chunk.usage) {
      outputTokens = chunk.usage.output_tokens;
    }
    if (chunk.type === 'message_start' && chunk.message.usage) {
      inputTokens = chunk.message.usage.input_tokens;
    }
  }

  const costUsd = calculateCost('anthropic', inputTokens, outputTokens);

  logger.debug(`Anthropic: ${inputTokens} in / ${outputTokens} out tokens, $${costUsd.toFixed(6)}`);

  return {
    content: fullContent,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    costUsd,
  };
}
