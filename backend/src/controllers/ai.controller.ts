import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { orchestrateAi } from '../services/ai/ai.orchestrator';
import { incrementUsage } from '../middleware/usage.middleware';
import { prisma } from '../lib/prisma';
import { sanitizePromptInput } from '../utils/helpers';
import { logger } from '../utils/logger';
import {
  codeReviewSystemPrompt,
  buildCodeReviewPrompt,
} from '../prompts/codeReview.prompt';
import {
  docGeneratorSystemPrompt,
  buildDocGeneratorPrompt,
} from '../prompts/docGenerator.prompt';
import {
  errorExplainerSystemPrompt,
  buildErrorExplainerPrompt,
} from '../prompts/errorExplainer.prompt';
import {
  stackMigratorSystemPrompt,
  buildStackMigratorPrompt,
} from '../prompts/stackMigrator.prompt';
import {
  testWriterSystemPrompt,
  buildTestWriterPrompt,
} from '../prompts/testWriter.prompt';
import {
  sqlBuilderSystemPrompt,
  buildSqlBuilderPrompt,
} from '../prompts/sqlBuilder.prompt';
import {
  securityScannerSystemPrompt,
  buildSecurityScannerPrompt,
} from '../prompts/securityScanner.prompt';

async function saveSession(
  userId: string,
  feature: string,
  title: string,
  inputCode: string | undefined,
  inputText: string | undefined,
  outputText: string,
  language: string | undefined,
  model: string,
  provider: string,
  usedFallback: boolean,
  inputTokens: number,
  outputTokens: number,
  costUsd: number,
  durationMs: number,
  fromLang?: string,
  toLang?: string
): Promise<string> {
  const session = await prisma.session.create({
    data: {
      userId,
      feature: feature as never,
      title,
      inputCode,
      inputText,
      outputText,
      language,
      fromLang,
      toLang,
      model,
      aiProvider: provider === 'anthropic' ? 'ANTHROPIC' : 'GROQ',
      usedFallback,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      costUsd,
      durationMs,
    },
  });
  return session.id;
}

export const aiController = {
  async codeReview(req: AuthRequest, res: Response): Promise<void> {
    const { code, language, context } = req.body;
    const userId = req.user!.id;
    const start = Date.now();

    const sanitizedCode = sanitizePromptInput(code);
    const prompt = buildCodeReviewPrompt(sanitizedCode, language, context);

    try {
      const result = await orchestrateAi({
        prompt,
        systemPrompt: codeReviewSystemPrompt,
        feature: 'CODE_REVIEW',
        userId,
        res,
      });

      await incrementUsage(userId, 'CODE_REVIEW');
      await saveSession(
        userId, 'CODE_REVIEW',
        `Code Review - ${language}`,
        code, undefined, result.content,
        language, result.provider === 'anthropic' ? process.env.ANTHROPIC_MODEL! : process.env.GROQ_MODEL!,
        result.provider, result.usedFallback,
        result.inputTokens, result.outputTokens, result.costUsd,
        Date.now() - start
      );
    } catch (err) {
      logger.error('Code review error:', err);
    }
  },

  async docGenerator(req: AuthRequest, res: Response): Promise<void> {
    const { code, language, docStyle } = req.body;
    const userId = req.user!.id;
    const start = Date.now();

    const prompt = buildDocGeneratorPrompt(sanitizePromptInput(code), language, docStyle);

    try {
      const result = await orchestrateAi({
        prompt,
        systemPrompt: docGeneratorSystemPrompt,
        feature: 'DOC_GENERATOR',
        userId,
        res,
      });

      await incrementUsage(userId, 'DOC_GENERATOR');
      await saveSession(
        userId, 'DOC_GENERATOR',
        `Docs - ${language} (${docStyle})`,
        code, undefined, result.content,
        language, result.provider === 'anthropic' ? process.env.ANTHROPIC_MODEL! : process.env.GROQ_MODEL!,
        result.provider, result.usedFallback,
        result.inputTokens, result.outputTokens, result.costUsd,
        Date.now() - start
      );
    } catch (err) {
      logger.error('Doc generator error:', err);
    }
  },

  async errorExplainer(req: AuthRequest, res: Response): Promise<void> {
    const { error, code, language, framework } = req.body;
    const userId = req.user!.id;
    const start = Date.now();

    const prompt = buildErrorExplainerPrompt(
      sanitizePromptInput(error),
      code ? sanitizePromptInput(code) : undefined,
      language,
      framework
    );

    try {
      const result = await orchestrateAi({
        prompt,
        systemPrompt: errorExplainerSystemPrompt,
        feature: 'ERROR_EXPLAINER',
        userId,
        res,
      });

      await incrementUsage(userId, 'ERROR_EXPLAINER');
      await saveSession(
        userId, 'ERROR_EXPLAINER',
        `Error - ${language || 'Unknown'}`,
        code, error, result.content,
        language, result.provider === 'anthropic' ? process.env.ANTHROPIC_MODEL! : process.env.GROQ_MODEL!,
        result.provider, result.usedFallback,
        result.inputTokens, result.outputTokens, result.costUsd,
        Date.now() - start
      );
    } catch (err) {
      logger.error('Error explainer error:', err);
    }
  },

  async stackMigrator(req: AuthRequest, res: Response): Promise<void> {
    const { code, fromLang, toLang } = req.body;
    const userId = req.user!.id;
    const start = Date.now();

    const prompt = buildStackMigratorPrompt(sanitizePromptInput(code), fromLang, toLang);

    try {
      const result = await orchestrateAi({
        prompt,
        systemPrompt: stackMigratorSystemPrompt,
        feature: 'STACK_MIGRATOR',
        userId,
        res,
      });

      await incrementUsage(userId, 'STACK_MIGRATOR');
      await saveSession(
        userId, 'STACK_MIGRATOR',
        `Migration: ${fromLang} → ${toLang}`,
        code, undefined, result.content,
        fromLang, result.provider === 'anthropic' ? process.env.ANTHROPIC_MODEL! : process.env.GROQ_MODEL!,
        result.provider, result.usedFallback,
        result.inputTokens, result.outputTokens, result.costUsd,
        Date.now() - start, fromLang, toLang
      );
    } catch (err) {
      logger.error('Stack migrator error:', err);
    }
  },

  async testWriter(req: AuthRequest, res: Response): Promise<void> {
    const { code, language, framework, testTypes, coverageGoal } = req.body;
    const userId = req.user!.id;
    const start = Date.now();

    const prompt = buildTestWriterPrompt(sanitizePromptInput(code), language, framework, testTypes, coverageGoal);

    try {
      const result = await orchestrateAi({
        prompt,
        systemPrompt: testWriterSystemPrompt,
        feature: 'TEST_WRITER',
        userId,
        res,
      });

      await incrementUsage(userId, 'TEST_WRITER');
      await saveSession(
        userId, 'TEST_WRITER',
        `Tests - ${language} (${framework})`,
        code, undefined, result.content,
        language, result.provider === 'anthropic' ? process.env.ANTHROPIC_MODEL! : process.env.GROQ_MODEL!,
        result.provider, result.usedFallback,
        result.inputTokens, result.outputTokens, result.costUsd,
        Date.now() - start
      );
    } catch (err) {
      logger.error('Test writer error:', err);
    }
  },

  async sqlBuilder(req: AuthRequest, res: Response): Promise<void> {
    const { question, schema, dialect } = req.body;
    const userId = req.user!.id;
    const start = Date.now();

    const prompt = buildSqlBuilderPrompt(sanitizePromptInput(question), schema, dialect);

    try {
      const result = await orchestrateAi({
        prompt,
        systemPrompt: sqlBuilderSystemPrompt,
        feature: 'SQL_BUILDER',
        userId,
        res,
      });

      await incrementUsage(userId, 'SQL_BUILDER');
      await saveSession(
        userId, 'SQL_BUILDER',
        `SQL - ${question.substring(0, 50)}`,
        undefined, question, result.content,
        dialect, result.provider === 'anthropic' ? process.env.ANTHROPIC_MODEL! : process.env.GROQ_MODEL!,
        result.provider, result.usedFallback,
        result.inputTokens, result.outputTokens, result.costUsd,
        Date.now() - start
      );
    } catch (err) {
      logger.error('SQL builder error:', err);
    }
  },

  async securityScanner(req: AuthRequest, res: Response): Promise<void> {
    const { code, language, scanDepth } = req.body;
    const userId = req.user!.id;
    const start = Date.now();

    const prompt = buildSecurityScannerPrompt(sanitizePromptInput(code), language, scanDepth);

    try {
      const result = await orchestrateAi({
        prompt,
        systemPrompt: securityScannerSystemPrompt,
        feature: 'SECURITY_SCANNER',
        userId,
        res,
      });

      await incrementUsage(userId, 'SECURITY_SCANNER');
      await saveSession(
        userId, 'SECURITY_SCANNER',
        `Security Scan - ${language}`,
        code, undefined, result.content,
        language, result.provider === 'anthropic' ? process.env.ANTHROPIC_MODEL! : process.env.GROQ_MODEL!,
        result.provider, result.usedFallback,
        result.inputTokens, result.outputTokens, result.costUsd,
        Date.now() - start
      );
    } catch (err) {
      logger.error('Security scanner error:', err);
    }
  },
};
