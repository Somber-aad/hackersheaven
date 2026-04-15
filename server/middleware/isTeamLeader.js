const Team = require('../models/Team');

/**
 * Per-team leader check middleware.
 * Expects req.params.teamId and optionally req.params.hackathonId.
 * Uses team.leaderId (not user.role) for accurate per-team scoping.
 */
const isTeamLeader = async (req, res, next) => {
  try {
    const teamId = req.params.teamId || req.body.teamId;
    if (!teamId) {
      return res.status(400).json({ error: 'teamId is required' });
    }

    const query = { _id: teamId, members: req.user.id };
    if (req.params.hackathonId) query.hackathonId = req.params.hackathonId;

    const team = await Team.findOne(query);
    if (!team) {
      return res.status(403).json({ error: 'Not authorized. You are not a member of this team.' });
    }

    if (team.leaderId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized. You are not the leader of this team.' });
    }

    req.team = team;
    next();
  } catch (err) {
    return res.status(500).json({ error: 'Server error' });
  }
};

module.exports = isTeamLeader;
