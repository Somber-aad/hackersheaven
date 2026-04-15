const express = require('express');
const Team = require('../models/Team');
const Task = require('../models/Task');
const User = require('../models/User');
const Channel = require('../models/Channel');
const verifyJWT = require('../middleware/auth');

const router = express.Router();

const DEFAULT_KANBAN_COLUMNS = [
  { id: 'backlog', label: 'To Do' },
  { id: 'inprogress', label: 'In Progress' },
  { id: 'done', label: 'Done' },
];

const slugify = (value) => {
  const base = String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return base || 'column';
};

// GET /api/teams/search — Search teams by name, optionally filter by hackathonId
router.get('/search', verifyJWT, async (req, res) => {
  try {
    const { query, hackathonId } = req.query;
    const filter = {};
    if (query) filter.name = { $regex: new RegExp(query, 'i') };
    if (hackathonId) filter.hackathonId = hackathonId;

    const teams = await Team.find(filter)
      .select('name hackathonName hackathonId members leaderId inviteCode')
      .populate('hackathonId', 'title')
      .limit(20)
      .lean();

    const userTeamIds = new Set(
      (await Team.find({ members: req.user.id }).select('_id').lean()).map(t => String(t._id))
    );

    const result = teams.map(t => ({
      _id: t._id,
      name: t.name,
      hackathonName: t.hackathonName || t.hackathonId?.title || '',
      memberCount: t.members.length,
      isMember: userTeamIds.has(String(t._id)),
    }));

    res.json({ teams: result });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/teams — Create a new team
router.post('/', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    const { name, hackathonName, hackathonId, deadline } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Team name is required' });
    }

    let inviteCode;
    let codeExists = true;
    while (codeExists) {
      inviteCode = Team.generateInviteCode();
      codeExists = await Team.findOne({ inviteCode });
    }

    const team = await Team.create({
      name: name.trim(),
      hackathonName: hackathonName || '',
      hackathonId: hackathonId || null,
      deadline: deadline ? new Date(deadline) : null,
      inviteCode,
      leaderId: user._id,
      members: [user._id]
    });

    // Add to teamIds array (multi-team support)
    await User.findByIdAndUpdate(user._id, {
      $addToSet: { teamIds: team._id },
      teamId: team._id, // keep for backward compat
      role: 'leader'
    });

    const defaultChannels = await Channel.insertMany([
      { teamId: team._id, name: 'general', type: 'chat', createdBy: user._id },
      { teamId: team._id, name: 'announcements', type: 'chat', createdBy: user._id },
      { teamId: team._id, name: 'project-brief', type: 'doc', createdBy: user._id }
    ]);

    return res.status(201).json({ team, channels: defaultChannels });
  } catch (error) {
    console.error('Create team error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/teams/join — Join a team via invite code
router.post('/join', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    const { inviteCode } = req.body;
    if (!inviteCode) {
      return res.status(400).json({ error: 'Invite code is required' });
    }

    const team = await Team.findOne({ inviteCode: inviteCode.toUpperCase() });
    if (!team) {
      return res.status(404).json({ error: 'Invalid invite code' });
    }

    if (team.members.some((m) => m.toString() === user._id.toString())) {
      return res.status(400).json({ error: 'You are already a member of this team' });
    }

    if (team.members.length >= 10) {
      return res.status(400).json({ error: 'Team is full (maximum 10 members)' });
    }

    team.members.push(user._id);
    await team.save();

    // Add to teamIds array (multi-team support)
    await User.findByIdAndUpdate(user._id, {
      $addToSet: { teamIds: team._id },
      teamId: team._id, // keep for backward compat
      role: 'member'
    });

    const channels = await Channel.find({ teamId: team._id });

    return res.status(200).json({ team, channels });
  } catch (error) {
    console.error('Join team error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/teams/:id — Get team details
router.get('/:id', verifyJWT, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('members', 'name email avatar isOnline role lastSeen')
      .populate('leaderId', 'name email avatar');

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Backfill defaults for existing teams created before kanbanColumns existed
    if (!Array.isArray(team.kanbanColumns) || team.kanbanColumns.length === 0) {
      team.kanbanColumns = DEFAULT_KANBAN_COLUMNS;
      await team.save();
    }

    const userId = req.user.id;
    const allChannels = await Channel.find({ teamId: team._id });
    const channels = allChannels.filter((ch) => {
      if (!ch.isPrivate) return true;
      if (ch.allowedMembers.length === 0) return true;
      return ch.allowedMembers.some((m) => m.toString() === userId);
    });

    return res.status(200).json({ team, channels });
  } catch (error) {
    console.error('Get team error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/teams/:id/kanban-columns — Add a new kanban column
router.post('/:id/kanban-columns', verifyJWT, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team || !team.members.some(m => m.toString() === req.user.id)) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const existing = (Array.isArray(team.kanbanColumns) && team.kanbanColumns.length > 0)
      ? team.kanbanColumns
      : DEFAULT_KANBAN_COLUMNS;
    const baseId = slugify(label).slice(0, 40);

    let nextId = baseId;
    let counter = 2;
    while (existing.some((c) => c.id === nextId)) {
      const suffix = `-${counter++}`;
      nextId = `${baseId.slice(0, 40 - suffix.length)}${suffix}`;
    }

    team.kanbanColumns = [...existing, { id: nextId, label }];
    await team.save();

    return res.status(200).json({ kanbanColumns: team.kanbanColumns });
  } catch (error) {
    console.error('Add kanban column error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/teams/:id/kanban-columns/:columnId — Rename a kanban column (label only)
router.patch('/:id/kanban-columns/:columnId', verifyJWT, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team || !team.members.some(m => m.toString() === req.user.id)) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const label = (req.body?.label || '').toString().trim();
    if (!label) {
      return res.status(400).json({ error: 'Column label is required' });
    }

    const existing = (Array.isArray(team.kanbanColumns) && team.kanbanColumns.length > 0)
      ? team.kanbanColumns
      : DEFAULT_KANBAN_COLUMNS;

    const index = existing.findIndex((c) => c.id === req.params.columnId);
    if (index === -1) {
      return res.status(404).json({ error: 'Column not found' });
    }

    existing[index].label = label;
    team.kanbanColumns = existing;
    await team.save();

    return res.status(200).json({ kanbanColumns: team.kanbanColumns });
  } catch (error) {
    console.error('Rename kanban column error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/teams/:id/kanban-columns/:columnId — Delete a kanban column
router.delete('/:id/kanban-columns/:columnId', verifyJWT, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team || !team.members.some(m => m.toString() === req.user.id)) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const existing = (Array.isArray(team.kanbanColumns) && team.kanbanColumns.length > 0)
      ? team.kanbanColumns
      : DEFAULT_KANBAN_COLUMNS;

    if (existing.length <= 1) {
      return res.status(400).json({ error: 'Cannot delete the last remaining column' });
    }

    const columnId = req.params.columnId;
    const found = existing.some((c) => c.id === columnId);
    if (!found) {
      return res.status(404).json({ error: 'Column not found' });
    }

    const remaining = existing.filter((c) => c.id !== columnId);
    const fallbackColumnId = (remaining.find((c) => c.id === 'backlog')?.id) || remaining[0].id;

    team.kanbanColumns = remaining;
    await team.save();

    await Task.updateMany(
      { teamId: team._id, status: columnId },
      { $set: { status: fallbackColumnId } }
    );

    return res.status(200).json({ kanbanColumns: team.kanbanColumns, fallbackColumnId });
  } catch (error) {
    console.error('Delete kanban column error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/teams/:id/leave — Leave a specific team
router.delete('/:id/leave', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const team = await Team.findById(req.params.id);

    if (!team) {
      await User.findByIdAndUpdate(user._id, { $pull: { teamIds: req.params.id } });
      return res.status(200).json({ success: true, message: 'Team no longer exists' });
    }

    if (!team.members.some(m => m.toString() === user._id.toString())) {
      return res.status(400).json({ error: 'You are not in this team' });
    }

    team.members = team.members.filter(m => m.toString() !== user._id.toString());
    await User.findByIdAndUpdate(user._id, { $pull: { teamIds: team._id } });

    if (team.members.length === 0) {
      await Channel.deleteMany({ teamId: team._id });
      await team.deleteOne();
      return res.status(200).json({ success: true, message: 'Team deleted (last member left)' });
    }

    if (team.leaderId.toString() === user._id.toString()) {
      team.leaderId = team.members[0];
      await User.findByIdAndUpdate(team.members[0], { role: 'leader' });
    }

    await team.save();
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Leave team error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/teams/leave — legacy route kept for backward compat
router.delete('/leave', verifyJWT, async (req, res) => {
  return res.status(400).json({ error: 'Please specify team: DELETE /api/teams/:id/leave' });
});

module.exports = router;
