import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.middleware';
import { aiRateLimit } from '../../middleware/rateLimit.middleware';
import { usageMiddleware } from '../../middleware/usage.middleware';
import { aiController } from '../../controllers/ai.controller';
import {
  codeReviewSchema,
  docGeneratorSchema,
  errorExplainerSchema,
  stackMigratorSchema,
  testWriterSchema,
  sqlBuilderSchema,
  securityScannerSchema,
} from '../../utils/validators';
import { Request, Response, NextFunction } from 'express';

const router = Router();

router.use(authMiddleware);
router.use(aiRateLimit);

function validate(schema: { safeParse: (data: unknown) => { success: boolean; error?: { errors: Array<{ message: string }> } } }) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ error: 'validation', message: result.error!.errors[0].message });
      return;
    }
    next();
  };
}

router.post('/code-review', validate(codeReviewSchema), usageMiddleware('CODE_REVIEW'), aiController.codeReview);
router.post('/doc-generator', validate(docGeneratorSchema), usageMiddleware('DOC_GENERATOR'), aiController.docGenerator);
router.post('/error-explainer', validate(errorExplainerSchema), usageMiddleware('ERROR_EXPLAINER'), aiController.errorExplainer);
router.post('/stack-migrator', validate(stackMigratorSchema), usageMiddleware('STACK_MIGRATOR'), aiController.stackMigrator);
router.post('/test-writer', validate(testWriterSchema), usageMiddleware('TEST_WRITER'), aiController.testWriter);
router.post('/sql-builder', validate(sqlBuilderSchema), usageMiddleware('SQL_BUILDER'), aiController.sqlBuilder);
router.post('/security-scanner', validate(securityScannerSchema), usageMiddleware('SECURITY_SCANNER'), aiController.securityScanner);

export default router;
