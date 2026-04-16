import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth.middleware';
import { requirePlan } from '../middleware/plan.middleware';
import { prisma } from '../lib/prisma';
import { githubService } from '../services/github.service';
import { gmailService } from '../services/gmail.service';
import { orchestrateAi } from '../services/ai/ai.orchestrator';
import { generateToken } from '../utils/helpers';
import { logger } from '../utils/logger';

const router = Router();

// ── GitHub Agent ──────────────────────────────────────────────

// Check Gmail connection status
router.get('/gmail/status', authMiddleware, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { gmailAccessToken: true } });
  res.json({ connected: !!user?.gmailAccessToken });
});

// Check GitHub connection status
router.get('/github/status', authMiddleware, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { githubAccessToken: true, githubUsername: true } });
  res.json({ connected: !!user?.githubAccessToken, username: user?.githubUsername });
});

// Start GitHub OAuth
router.get('/github/connect', authMiddleware, requirePlan('PRO', 'TEAM'), (req: AuthRequest, res: Response) => {
  const state = `${req.user!.id}:${generateToken(16)}`;
  const url = githubService.getAuthUrl(state);
  res.json({ url });
});

// GitHub OAuth callback
router.get('/github/callback', async (req: Request, res: Response) => {
  const { code, state } = req.query as { code: string; state: string };
  const userId = state?.split(':')[0];

  try {
    const { accessToken, username } = await githubService.exchangeCode(code);
    await prisma.user.update({
      where: { id: userId },
      data: { githubAccessToken: accessToken, githubUsername: username },
    });
    res.redirect(`${process.env.APP_URL}/github-agent?connected=true`);
  } catch (err) {
    logger.error('GitHub OAuth error:', err);
    res.redirect(`${process.env.APP_URL}/github-agent?error=true`);
  }
});

// Disconnect GitHub
router.delete('/github/disconnect', authMiddleware, async (req: AuthRequest, res: Response) => {
  await prisma.user.update({ where: { id: req.user!.id }, data: { githubAccessToken: null, githubUsername: null } });
  res.json({ message: 'GitHub disconnected' });
});

// Get GitHub repos
router.get('/github/repos', authMiddleware, requirePlan('PRO', 'TEAM'), async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { githubAccessToken: true, githubUsername: true } });
  if (!user?.githubAccessToken) { res.status(400).json({ error: 'not_connected', message: 'Connect GitHub first' }); return; }
  const repos = await githubService.getRepos(user.githubAccessToken);
  res.json({ repos, username: user.githubUsername });
});

// Get repo contents
router.get('/github/repos/:owner/:repo/contents', authMiddleware, requirePlan('PRO', 'TEAM'), async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { githubAccessToken: true } });
  if (!user?.githubAccessToken) { res.status(400).json({ error: 'not_connected' }); return; }
  const { owner, repo } = req.params as { owner: string; repo: string };
  const path = String(req.query.path || '');
  const contents = await githubService.getRepoContents(user.githubAccessToken, owner, repo, path);
  res.json({ contents });
});

// Get file content
router.get('/github/repos/:owner/:repo/file', authMiddleware, requirePlan('PRO', 'TEAM'), async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { githubAccessToken: true } });
  if (!user?.githubAccessToken) { res.status(400).json({ error: 'not_connected' }); return; }
  const { owner, repo } = req.params as { owner: string; repo: string };
  const path = String(req.query.path || '');
  const content = await githubService.getFileContent(user.githubAccessToken, owner, repo, path);
  res.json({ content });
});

// GitHub AI Chat — fetches actual repo structure and passes as context
router.post('/github/chat', authMiddleware, requirePlan('PRO', 'TEAM'), async (req: AuthRequest, res: Response) => {
  const { message, repoFullName } = req.body;
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { githubAccessToken: true, githubUsername: true } });
  if (!user?.githubAccessToken) { res.status(400).json({ error: 'not_connected' }); return; }

  let repoContext = '';

  // If a repo is selected, fetch its actual structure and key files
  if (repoFullName) {
    try {
      const [owner, repo] = repoFullName.split('/');
      const contents = await githubService.getRepoContents(user.githubAccessToken, owner, repo, '');

      // Get file tree
      const fileList = (contents as Array<{ name: string; type: string; path: string }>)
        .map((f) => `${f.type === 'dir' ? '📁' : '📄'} ${f.name}`)
        .join('\n');

      // Try to read key files for context
      const keyFiles = ['README.md', 'package.json', 'index.js', 'index.ts', 'main.py', 'app.py', 'src/index.js', 'src/index.ts', 'src/app.js', 'src/app.ts'];
      const fileContents: string[] = [];

      for (const filePath of keyFiles) {
        try {
          const content = await githubService.getFileContent(user.githubAccessToken, owner, repo, filePath);
          if (content) {
            fileContents.push(`\n--- ${filePath} ---\n${content.slice(0, 2000)}`);
          }
        } catch { /* file doesn't exist */ }
        if (fileContents.length >= 3) break; // limit to 3 key files
      }

      repoContext = `Repository: ${repoFullName}
Root files/folders:
${fileList}

Key file contents:
${fileContents.join('\n')}`;
    } catch (err) {
      logger.warn('Failed to fetch repo context:', err);
    }
  }

  const systemPrompt = `You are an expert GitHub code assistant for @${user.githubUsername}.
You have direct access to the repository code and can analyze it in detail.
Be specific, actionable, and reference actual file names and code when relevant.
When asked about errors, analyze the actual code structure provided.
When suggesting improvements, reference specific files and line patterns.
Format your responses with markdown — use code blocks, bullet points, and headers.

${repoContext ? `REPOSITORY CONTEXT:\n${repoContext}` : 'No specific repository selected. Answer general GitHub/coding questions.'}`;

  await orchestrateAi({ prompt: message, systemPrompt, feature: 'CODE_REVIEW', userId: req.user!.id, res });
});

// ── Gmail Agent ───────────────────────────────────────────────

// Start Gmail OAuth
router.get('/gmail/connect', authMiddleware, requirePlan('PRO', 'TEAM'), (req: AuthRequest, res: Response) => {
  const state = req.user!.id;
  const url = gmailService.getAuthUrl(state);
  res.json({ url });
});

// Gmail OAuth callback
router.get('/gmail/callback', async (req: Request, res: Response) => {
  const { code, state: userId } = req.query as { code: string; state: string };

  try {
    const { accessToken, refreshToken, email } = await gmailService.exchangeCode(code);
    await prisma.user.update({
      where: { id: userId },
      data: { gmailAccessToken: accessToken, gmailRefreshToken: refreshToken },
    });
    res.redirect(`${process.env.APP_URL}/gmail-agent?connected=true`);
  } catch (err) {
    logger.error('Gmail OAuth error:', err);
    res.redirect(`${process.env.APP_URL}/gmail-agent?error=true`);
  }
});

// Disconnect Gmail
router.delete('/gmail/disconnect', authMiddleware, async (req: AuthRequest, res: Response) => {
  await prisma.user.update({ where: { id: req.user!.id }, data: { gmailAccessToken: null, gmailRefreshToken: null } });
  res.json({ message: 'Gmail disconnected' });
});

// List emails
router.get('/gmail/emails', authMiddleware, requirePlan('PRO', 'TEAM'), async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { gmailAccessToken: true, gmailRefreshToken: true } });
  if (!user?.gmailAccessToken) { res.status(400).json({ error: 'not_connected', message: 'Connect Gmail first' }); return; }
  const query = req.query.q as string || '';
  const emails = await gmailService.listEmails(user.gmailAccessToken, user.gmailRefreshToken || '', query);
  res.json({ emails });
});

// Get single email
router.get('/gmail/emails/:id', authMiddleware, requirePlan('PRO', 'TEAM'), async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { gmailAccessToken: true, gmailRefreshToken: true } });
  if (!user?.gmailAccessToken) { res.status(400).json({ error: 'not_connected' }); return; }
  const id = req.params.id as string;
  const email = await gmailService.getEmail(user.gmailAccessToken, user.gmailRefreshToken || '', id);
  res.json({ email });
});

// Send email
router.post('/gmail/send', authMiddleware, requirePlan('PRO', 'TEAM'), async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { gmailAccessToken: true, gmailRefreshToken: true } });
  if (!user?.gmailAccessToken) { res.status(400).json({ error: 'not_connected' }); return; }
  const { to, subject, body } = req.body;
  await gmailService.sendEmail(user.gmailAccessToken, user.gmailRefreshToken || '', to, subject, body);
  res.json({ message: 'Email sent' });
});

// Gmail AI Chat
router.post('/gmail/chat', authMiddleware, requirePlan('PRO', 'TEAM'), async (req: AuthRequest, res: Response) => {
  const { message, emailContext } = req.body;
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { gmailAccessToken: true } });
  if (!user?.gmailAccessToken) { res.status(400).json({ error: 'not_connected' }); return; }

  const systemPrompt = `You are an intelligent email assistant with access to the user's Gmail.
You help draft emails, summarize threads, suggest replies, organize inbox, and automate email workflows.
Be professional, concise, and helpful. When drafting emails, match the user's tone.
${emailContext ? `Current email context:\n${emailContext}` : ''}`;

  await orchestrateAi({ prompt: message, systemPrompt, feature: 'DOC_GENERATOR', userId: req.user!.id, res });
});

export default router;
