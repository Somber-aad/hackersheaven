const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Team = require('../models/Team');
const Hackathon = require('../models/Hackathon');
const verifyJWT = require('../middleware/auth');

const computeStatus = (h) => {
  const now = new Date();
  if (now < new Date(h.startDate)) return 'upcoming';
  if (now > new Date(h.endDate)) return 'ended';
  return 'ongoing';
};

// GET /api/user/dashboard
router.get('/dashboard', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password').lean();

    // Get all teams the user is a member of
    const allTeams = await Team.find({ members: user._id })
      .populate('members', 'name avatar isOnline')
      .populate('leaderId', 'name avatar')
      .select('name hackathonName hackathonId deadline inviteCode members leaderId')
      .lean();

    // Attach hackathon info to each team
    const hackathonIds = [...new Set(allTeams.map(t => t.hackathonId).filter(Boolean).map(String))];
    const hackathons = await Hackathon.find({ _id: { $in: hackathonIds } }).lean();
    const hackathonMap = Object.fromEntries(hackathons.map(h => [String(h._id), { ...h, status: computeStatus(h) }]));

    const teams = allTeams.map(t => ({
      ...t,
      hackathon: t.hackathonId ? hackathonMap[String(t.hackathonId)] || null : null,
    }));

    // Hackathons user hasn't joined any team in
    const joinedHackathonIds = new Set(hackathonIds);
    const allHackathons = await Hackathon.find({ isPublic: true }).sort({ startDate: -1 }).lean();
    const discoverHackathons = allHackathons
      .map(h => ({ ...h, status: computeStatus(h) }))
      .filter(h => !joinedHackathonIds.has(String(h._id)));

    res.json({ user, teams, discoverHackathons });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
