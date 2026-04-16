import { Response } from 'express';
import { Feature } from '@prisma/client';
import { streamWithAnthropic } from './anthropic.service';
import { streamWithGroq } from './groq.service';
import { logger } from '../../utils/logger';
import { prisma } from '../../lib/prisma';

export interface AiRequest {
  prompt: string;
  systemPrompt: string;
  maxTokens?: number;
  feature: Feature;
  userId: string;
  res: Response;
}

export interface AiResult {
  content: string;
  provider: 'anthropic' | 'groq';
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: number;
  usedFallback: boolean;
}

function shouldUseFallback(): boolean {
  if (process.env.FORCE_GROQ === 'true') return true;
  if (!process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY.trim() === '') return true;
  return false;
}

export async function orchestrateAi(request: AiRequest): Promise<AiResult> {
  const { prompt, systemPrompt, maxTokens = 4096, feature, userId, res } = request;

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const useFallback = shouldUseFallback();

  if (!useFallback) {
    // Try Anthropic first
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      try {
        const result = await streamWithAnthropic(systemPrompt, prompt, res, maxTokens);

        // Log fallback event (not a fallback)
        await logAiUsage(userId, feature, 'anthropic', result.inputTokens, result.outputTokens, result.costUsd, false);

        res.write(`data: ${JSON.stringify({ type: 'done', metadata: { provider: 'anthropic', ...result } })}\n\n`);
        res.end();

        return { ...result, provider: 'anthropic', usedFallback: false };
      } catch (err: unknown) {
        attempts++;
        const error = err as { status?: number; code?: string; message?: string };
        const status = error?.status;

        logger.warn(`Anthropic attempt ${attempts} failed: ${error?.message}`);

        // Immediate fallback conditions
        if (status === 429 || !process.env.ANTHROPIC_API_KEY) {
          logger.info('Anthropic rate limited or key missing, switching to Groq');
          break;
        }

        // Retry conditions (500, 502, 503)
        if (status && [500, 502, 503].includes(status)) {
          if (attempts >= 2) {
            logger.info('Anthropic server error after 2 retries, switching to Groq');
            break;
          }
          // Exponential backoff
          await sleep(Math.pow(2, attempts) * 1000);
          continue;
        }

        // Network errors or timeout → fallback immediately
        break;
      }
    }
  }

  // Groq fallback
  try {
    logger.info(`Using Groq fallback for feature: ${feature}`);

    // Notify frontend of provider switch
    res.write(`data: ${JSON.stringify({ type: 'provider', provider: 'groq' })}\n\n`);

    const result = await streamWithGroq(systemPrompt, prompt, res, maxTokens);

    await logAiUsage(userId, feature, 'groq', result.inputTokens, result.outputTokens, result.costUsd, true);

    res.write(`data: ${JSON.stringify({ type: 'done', metadata: { provider: 'groq', ...result } })}\n\n`);
    res.end();

    return { ...result, provider: 'groq', usedFallback: true };
  } catch (groqErr) {
    logger.error('Groq fallback also failed:', groqErr);
    res.write(
      `data: ${JSON.stringify({ type: 'error', message: 'AI services are temporarily unavailable. Please try again.' })}\n\n`
    );
    res.end();
    throw new Error('All AI providers failed');
  }
}

async function logAiUsage(
  userId: string,
  feature: Feature,
  provider: 'anthropic' | 'groq',
  inputTokens: number,
  outputTokens: number,
  costUsd: number,
  usedFallback: boolean
): Promise<void> {
  try {
    await prisma.apiUsage.create({
      data: {
        userId,
        feature,
        aiProvider: provider === 'anthropic' ? 'ANTHROPIC' : 'GROQ',
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        costUsd,
        usedFallback,
      },
    });
  } catch (err) {
    logger.error('Failed to log AI usage:', err);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
