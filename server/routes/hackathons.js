const express = require('express');
const router = express.Router();
const Hackathon = require('../models/Hackathon');
const Team = require('../models/Team');
const User = require('../models/User');
const Channel = require('../models/Channel');
const verifyJWT = require('../middleware/auth');

// Recompute status helper
const computeStatus = (h) => {
  const now = new Date();
  if (now < new Date(h.startDate)) return 'upcoming';
  if (now > new Date(h.endDate)) return 'ended';
  return 'ongoing';
};

// GET /api/hackathons — list all public hackathons
router.get('/', async (req, res) => {
  try {
    const hackathons = await Hackathon.find({ isPublic: true }).sort({ startDate: -1 }).lean();
    const result = hackathons.map(h => ({ ...h, status: computeStatus(h) }));
    res.json({ hackathons: result });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/hackathons — create hackathon
router.post('/', verifyJWT, async (req, res) => {
  try {
    const { title, description, startDate, endDate, deadline, isPublic } = req.body;
    if (!title || !startDate || !endDate) {
      return res.status(400).json({ error: 'title, startDate and endDate are required' });
    }
    if (deadline && new Date(deadline) <= new Date()) {
      return res.status(400).json({ error: 'deadline must be a future date' });
    }
    const hackathon = await Hackathon.create({
      title, description, startDate, endDate,
      deadline: deadline || null,
      isPublic: isPublic !== false,
      createdBy: req.user.id,
    });
    res.status(201).json({ hackathon });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/hackathons/:id/deadline — update deadline (creator only)
router.patch('/:id/deadline', verifyJWT, async (req, res) => {
  try {
    const { deadline } = req.body;
    if (!deadline) return res.status(400).json({ error: 'deadline is required' });
    if (new Date(deadline) <= new Date()) return res.status(400).json({ error: 'deadline must be a future date' });

    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) return res.status(404).json({ error: 'Hackathon not found' });
    if (hackathon.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the creator can update the deadline' });
    }

    hackathon.deadline = new Date(deadline);
    await hackathon.save();
    hackathon._doc.status = computeStatus(hackathon);
    res.json({ hackathon });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/hackathons/:id — single hackathon with teams
router.get('/:id', async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id)
      .populate('teams', 'name members leaderId inviteCode')
      .lean();
    if (!hackathon) return res.status(404).json({ error: 'Hackathon not found' });
    hackathon.status = computeStatus(hackathon);
    res.json({ hackathon });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/hackathons/:id/join — create or join a team inside a hackathon
router.post('/:id/join', verifyJWT, async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) return res.status(404).json({ error: 'Hackathon not found' });

    const user = await User.findById(req.user.id);
    const { action, teamName, inviteCode } = req.body; // action: 'create' | 'join'

    if (action === 'create') {
      if (!teamName?.trim()) return res.status(400).json({ error: 'Team name required' });
      if (user.teamId) return res.status(400).json({ error: 'Leave your current team first' });

      let code;
      let exists = true;
      while (exists) { code = Team.generateInviteCode(); exists = await Team.findOne({ inviteCode: code }); }

      const team = await Team.create({
        name: teamName.trim(),
        hackathonName: hackathon.title,
        hackathonId: hackathon._id,
        inviteCode: code,
        leaderId: user._id,
        members: [user._id],
      });

      hackathon.teams.push(team._id);
      await hackathon.save();

      user.teamId = team._id;
      user.role = 'leader';
      await user.save();

      await Channel.insertMany([
        { teamId: team._id, name: 'general', type: 'chat', createdBy: user._id },
        { teamId: team._id, name: 'announcements', type: 'chat', createdBy: user._id },
        { teamId: team._id, name: 'project-brief', type: 'doc', createdBy: user._id },
      ]);

      return res.status(201).json({ team, hackathon });
    }

    if (action === 'join') {
      if (!inviteCode) return res.status(400).json({ error: 'Invite code required' });
      if (user.teamId) return res.status(400).json({ error: 'Leave your current team first' });

      const team = await Team.findOne({ inviteCode: inviteCode.toUpperCase(), hackathonId: hackathon._id });
      if (!team) return res.status(404).json({ error: 'Team not found in this hackathon' });
      if (team.members.length >= 10) return res.status(400).json({ error: 'Team is full' });

      team.members.push(user._id);
      await team.save();

      user.teamId = team._id;
      user.role = 'member';
      await user.save();

      if (!hackathon.teams.includes(team._id)) {
        hackathon.teams.push(team._id);
        await hackathon.save();
      }

      return res.status(200).json({ team, hackathon });
    }

    return res.status(400).json({ error: 'action must be "create" or "join"' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
