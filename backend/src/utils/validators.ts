import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  rememberMe: z.boolean().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
});

export const codeReviewSchema = z.object({
  code: z.string().min(1).max(50000),
  language: z.string().min(1),
  context: z.string().max(1000).optional(),
});

export const docGeneratorSchema = z.object({
  code: z.string().min(1).max(50000),
  language: z.string().min(1),
  docStyle: z.string().min(1),
});

export const errorExplainerSchema = z.object({
  error: z.string().min(1).max(10000),
  code: z.string().max(20000).optional(),
  language: z.string().optional(),
  framework: z.string().optional(),
  conversationHistory: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string() }))
    .max(20)
    .optional(),
});

export const stackMigratorSchema = z.object({
  code: z.string().min(1).max(50000),
  fromLang: z.string().min(1),
  toLang: z.string().min(1),
});

export const testWriterSchema = z.object({
  code: z.string().min(1).max(50000),
  language: z.string().min(1),
  framework: z.string().min(1),
  testTypes: z.array(z.string()).min(1),
  coverageGoal: z.number().min(0).max(100),
});

export const sqlBuilderSchema = z.object({
  question: z.string().min(1).max(2000),
  schema: z.string().max(10000).optional(),
  dialect: z.string().min(1),
});

export const securityScannerSchema = z.object({
  code: z.string().min(1).max(50000),
  language: z.string().min(1),
  scanDepth: z.enum(['Quick', 'Standard', 'Deep']),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
});

export const updatePreferencesSchema = z.object({
  defaultLanguage: z.string().optional(),
  defaultTestFramework: z.string().optional(),
  defaultSqlDialect: z.string().optional(),
  theme: z.string().optional(),
  editorFontSize: z.number().min(10).max(24).optional(),
  editorFontFamily: z.string().optional(),
  autoSaveSessions: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  weeklyDigest: z.boolean().optional(),
});

export const teamInviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['ADMIN', 'USER']),
});

export const feedbackSchema = z.object({
  message: z.string().min(10).max(5000),
  type: z.enum(['BUG', 'FEATURE', 'GENERAL', 'BILLING']),
  email: z.string().email().optional(),
});

export const rateSessionSchema = z.object({
  rating: z.number().min(1).max(5),
});
