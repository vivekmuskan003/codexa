import { Router } from 'express';
import { teamController } from '../controllers/team.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requirePlan } from '../middleware/plan.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', teamController.getTeam);
router.post('/', requirePlan('TEAM'), teamController.createTeam);
router.post('/invite', requirePlan('TEAM'), teamController.inviteMember);
router.post('/join', teamController.acceptInvite);
router.delete('/members/:memberId', requirePlan('TEAM'), teamController.removeMember);
router.get('/prompts', requirePlan('TEAM'), teamController.getSharedPrompts);
router.post('/prompts', requirePlan('TEAM'), teamController.createSharedPrompt);
router.get('/analytics', requirePlan('TEAM'), teamController.getTeamAnalytics);

export default router;
