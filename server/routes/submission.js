const express = require('express');
const crypto = require('crypto');
const Submission = require('../models/Submission');
const Team = require('../models/Team');
const User = require('../models/User');
const verifyJWT = require('../middleware/auth');

const router = express.Router();

// Helper: generate a public slug from team name
const generateSlug = (teamName) => {
  const base = teamName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const suffix = crypto.randomBytes(2).toString('hex'); // 4 hex chars
  return `${base}-${suffix}`;
};

// Helper: check team membership
const verifyTeamMembership = async (userId, teamId) => {
  const user = await User.findById(userId);
  if (!user || !user.teamId || user.teamId.toString() !== teamId) {
    return null;
  }
  return user;
};

// GET /api/submission/:teamId — Get submission or empty template
router.get('/:teamId', verifyJWT, async (req, res) => {
  try {
    const user = await verifyTeamMembership(req.user.id, req.params.teamId);
    if (!user) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    let submission = await Submission.findOne({ teamId: req.params.teamId });
    const team = await Team.findById(req.params.teamId);

    if (!submission) {
      // Return empty template shape
      return res.status(200).json({
        submission: {
          teamId: req.params.teamId,
          projectTitle: team?.projectTitle || '',
          projectTagline: team?.projectTagline || '',
          problemStatement: '',
          solutionSummary: '',
          features: [],
          techStack: [],
          demoLink: '',
          repoLink: '',
          videoLink: '',
          isPublic: false,
          publicSlug: null
        }
      });
    }

    // Mix team fields back in for the frontend
    const mergedSubmission = submission.toObject();
    mergedSubmission.projectTitle = team?.projectTitle || '';
    mergedSubmission.projectTagline = team?.projectTagline || '';

    return res.status(200).json({ submission: mergedSubmission });
  } catch (error) {
    console.error('Get submission error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/submission/:teamId — Update submission fields
router.patch('/:teamId', verifyJWT, async (req, res) => {
  try {
    const user = await verifyTeamMembership(req.user.id, req.params.teamId);
    if (!user) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const { teamId } = req.params;
    const updates = req.body;

    // Remove fields that shouldn't be directly set
    delete updates.teamId;
    delete updates._id;

    // Sync team-level updates
    if (updates.projectTagline !== undefined || updates.projectTitle !== undefined) {
      const teamUpdates = {};
      if (updates.projectTagline !== undefined) teamUpdates.projectTagline = updates.projectTagline;
      if (updates.projectTitle !== undefined) teamUpdates.projectTitle = updates.projectTitle;
      await Team.findByIdAndUpdate(teamId, teamUpdates);
      
      delete updates.projectTagline;
      delete updates.projectTitle;
    }

    let submission = await Submission.findOne({ teamId });

    if (!submission) {
      // Create new submission with updates
      const team = await Team.findById(teamId);
      const slug = generateSlug(team?.name || 'team');

      submission = await Submission.create({
        teamId,
        publicSlug: slug,
        ...updates
      });
    } else {
      // Auto-generate slug if missing
      if (!submission.publicSlug) {
        const team = await Team.findById(teamId);
        submission.publicSlug = generateSlug(team?.name || 'team');
      }

      Object.assign(submission, updates);
      await submission.save();
    }

    return res.status(200).json({ submission });
  } catch (error) {
    console.error('Update submission error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/submission/:teamId/publish — Publish submission
router.post('/:teamId/publish', verifyJWT, async (req, res) => {
  try {
    const { teamId } = req.params;

    const user = await verifyTeamMembership(req.user.id, teamId);
    if (!user) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    let submission = await Submission.findOne({ teamId });
    if (!submission) {
      return res.status(404).json({ error: 'No submission found. Save a draft first.' });
    }

    if (!submission.publicSlug) {
      submission.publicSlug = generateSlug(team.name);
    }

    submission.isPublic = true;
    await submission.save();

    // Also mark team submission status
    team.submissionStatus = 'submitted';
    await team.save();

    return res.status(200).json({
      publicUrl: `/judge/${submission.publicSlug}`
    });
  } catch (error) {
    console.error('Publish submission error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /judge/:slug — Public judge view (NO auth)
router.get('/judge/:slug', async (req, res) => {
  try {
    const submission = await Submission.findOne({
      publicSlug: req.params.slug,
      isPublic: true
    });

    if (!submission) {
      return res.status(404).json({ error: 'Submission not found or not public' });
    }

    const team = await Team.findById(submission.teamId)
      .populate('members', 'name avatar role')
      .populate('leaderId', 'name avatar');

    return res.status(200).json({
      submission,
      team: {
        name: team.name,
        hackathonName: team.hackathonName,
        projectTitle: team.projectTitle,
        projectTagline: team.projectTagline,
        leader: team.leaderId,
        members: team.members
      }
    });
  } catch (error) {
    console.error('Judge view error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
