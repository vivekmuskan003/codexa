import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { prisma } from '../lib/prisma';
import { emailService } from '../services/email.service';
import { generateToken, slugify } from '../utils/helpers';
import { teamInviteSchema } from '../utils/validators';

export const teamController = {
  async getTeam(req: AuthRequest, res: Response): Promise<void> {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { teamId: true } });
    if (!user?.teamId) { res.status(404).json({ error: 'no_team' }); return; }

    const team = await prisma.team.findUnique({
      where: { id: user.teamId },
      include: {
        members: { select: { id: true, name: true, email: true, avatarUrl: true, createdAt: true } },
        invites: { where: { accepted: false, expiresAt: { gt: new Date() } } },
      },
    });

    if (!team) { res.status(404).json({ error: 'no_team' }); return; }

    // Attach team role to each member based on ownerId
    const membersWithRole = team.members.map((m) => ({
      ...m,
      teamRole: m.id === team.ownerId ? 'OWNER' : 'MEMBER',
    }));

    res.json({ ...team, members: membersWithRole });
  },

  async createTeam(req: AuthRequest, res: Response): Promise<void> {
    const { name } = req.body;
    if (!name) { res.status(400).json({ error: 'name_required' }); return; }

    const slug = slugify(name) + '-' + Date.now();
    const team = await prisma.team.create({
      data: { name, slug, ownerId: req.user!.id },
    });

    await prisma.user.update({ where: { id: req.user!.id }, data: { teamId: team.id, plan: 'TEAM' } });
    res.status(201).json(team);
  },

  async inviteMember(req: AuthRequest, res: Response): Promise<void> {
    const parsed = teamInviteSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: 'validation' }); return; }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { teamId: true, name: true } });
    if (!user?.teamId) { res.status(400).json({ error: 'no_team' }); return; }

    const team = await prisma.team.findUnique({ where: { id: user.teamId }, include: { members: true } });
    if (!team) { res.status(404).json({ error: 'not_found' }); return; }

    if (team.members.length >= team.maxMembers) {
      res.status(400).json({ error: 'team_full', message: `Team is at max capacity (${team.maxMembers} members)` });
      return;
    }

    const token = generateToken();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 72);

    await prisma.teamInvite.create({
      data: { teamId: user.teamId, email: parsed.data.email, token, expiresAt },
    });

    await emailService.sendTeamInvite(parsed.data.email, user.name || 'Someone', team.name, token);
    res.json({ message: 'Invitation sent' });
  },

  async acceptInvite(req: AuthRequest, res: Response): Promise<void> {
    const { token } = req.body;
    const invite = await prisma.teamInvite.findUnique({ where: { token } });

    if (!invite || invite.accepted || invite.expiresAt < new Date()) {
      res.status(400).json({ error: 'invalid_invite', message: 'Invalid or expired invitation' });
      return;
    }

    await prisma.teamInvite.update({ where: { id: invite.id }, data: { accepted: true } });
    await prisma.user.update({ where: { id: req.user!.id }, data: { teamId: invite.teamId, plan: 'TEAM' } });

    res.json({ message: 'Joined team successfully' });
  },

  async removeMember(req: AuthRequest, res: Response): Promise<void> {
    const memberId = req.params.memberId as string;
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { teamId: true } });
    if (!user?.teamId) { res.status(400).json({ error: 'no_team' }); return; }

    const team = await prisma.team.findUnique({ where: { id: user.teamId } });
    if (!team || team.ownerId !== req.user!.id) {
      res.status(403).json({ error: 'forbidden', message: 'Only team owner can remove members' });
      return;
    }

    await prisma.user.update({ where: { id: memberId }, data: { teamId: null, plan: 'FREE' } });
    res.json({ message: 'Member removed' });
  },

  async getSharedPrompts(req: AuthRequest, res: Response): Promise<void> {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { teamId: true } });
    if (!user?.teamId) { res.json({ prompts: [] }); return; }

    const prompts = await prisma.sharedPrompt.findMany({
      where: { teamId: user.teamId },
      orderBy: { usageCount: 'desc' },
    });
    res.json({ prompts });
  },

  async createSharedPrompt(req: AuthRequest, res: Response): Promise<void> {
    const { title, description, prompt, feature } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { teamId: true } });
    if (!user?.teamId) { res.status(400).json({ error: 'no_team' }); return; }

    const created = await prisma.sharedPrompt.create({
      data: { teamId: user.teamId, title, description, prompt, feature, createdBy: req.user!.id },
    });
    res.status(201).json(created);
  },

  async getTeamAnalytics(req: AuthRequest, res: Response): Promise<void> {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { teamId: true } });
    if (!user?.teamId) { res.status(400).json({ error: 'no_team' }); return; }

    const team = await prisma.team.findUnique({ where: { id: user.teamId }, include: { members: { select: { id: true } } } });
    if (!team) { res.status(404).json({ error: 'not_found' }); return; }

    const memberIds = team.members.map((m) => m.id);
    const { days = '30' } = req.query as { days: string };
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));

    const usage = await prisma.apiUsage.findMany({
      where: { userId: { in: memberIds }, createdAt: { gte: since } },
    });

    res.json({ usage, memberCount: memberIds.length });
  },
};
