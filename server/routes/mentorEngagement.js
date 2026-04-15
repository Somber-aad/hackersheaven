const express = require('express');
const router = express.Router();
const Mentor = require('../models/Mentor');
const Team = require('../models/Team');
const MentorEngagement = require('../models/MentorEngagement');
const verifyJWT = require('../middleware/auth'); // Existing user auth
const { verifyMentorJWT } = require('../middleware/mentorAuth');

// ━━ TEAM-FACING ━━

// @route   POST /api/mentor/engage/:mentorId/request
// @desc    Team leader requests a mentor
router.post('/:mentorId/request', verifyJWT, async (req, res) => {
  try {
    const { mentorId } = req.params;
    const { message, projectTitle, problemStatement, hackathonName, hackathonDate, teamSkills } = req.body;

    const mentor = await Mentor.findById(mentorId);
    if (!mentor || !mentor.isPublished || !mentor.isAvailable) {
      return res.status(400).json({ error: "Mentor is not available for requests" });
    }

    // Find the team where this user is a member — use teamId from body or fall back to user.teamId
    const teamId = req.body.teamId || req.user.teamId;
    const team = await Team.findOne({ _id: teamId, members: req.user.id });
    if (!team) {
      return res.status(404).json({ error: "Team not found. Make sure you are in a team." });
    }

    // Per-team leader check
    if (team.leaderId.toString() !== req.user.id) {
      return res.status(403).json({ error: "Only the team leader can request a mentor" });
    }

    // Check for existing pending/active engagement
    const existing = await MentorEngagement.findOne({
      teamId: team._id,
      mentorId: mentor._id,
      status: { $in: ['pending', 'payment_pending', 'paid', 'active'] }
    });

    if (existing) {
      return res.status(400).json({ error: "An active request already exists for this mentor" });
    }

    const engagement = await MentorEngagement.create({
      mentorId,
      teamId: team._id,
      leaderId: req.user.id,
      message,
      projectTitle: projectTitle || team.projectTitle,
      problemStatement,
      hackathonName: hackathonName || team.hackathonName,
      hackathonDate,
      teamSize: team.members.length + 1, // Including leader
      teamSkills,
      agreedRate: mentor.sessionRate
    });

    // Notify Mentor
    await mentor.addNotification(
      'team_request',
      'New team request',
      `${team.name} wants to work with you`,
      { teamId: team._id, engagementId: engagement._id }
    );

    // Socket emit to mentor
    const io = req.app.get('io');
    if (io) {
      io.to(`mentor:${mentorId}`).emit('mentor:new_request', {
        engagementId: engagement._id,
        teamName: team.name,
        leaderId: req.user.id,
        hackathonName: engagement.hackathonName,
        message: engagement.message,
        requestedAt: engagement.createdAt
      });
    }

    res.status(201).json({ engagement, message: "Request sent to mentor" });
  } catch (err) {
    console.error('Request Mentor Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/mentor/engage/my-requests
// @desc    Get all requests made by the user's team
router.get('/my-requests', verifyJWT, async (req, res) => {
  try {
    if (!req.user.teamId) return res.json({ engagements: [] });

    const engagements = await MentorEngagement.find({ teamId: req.user.teamId })
      .populate('mentorId', 'name avatar headline rating sessionRate')
      .sort({ createdAt: -1 });

    res.json({ engagements });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/mentor/engage/:engagementId
// @desc    Get single engagement detail (Team view)
router.get('/:engagementId', verifyJWT, async (req, res) => {
  try {
    const engagement = await MentorEngagement.findById(req.params.engagementId)
      .populate('mentorId', 'name avatar headline rating bio skills socialLinks sessionRate');

    if (!engagement) return res.status(404).json({ error: "Engagement not found" });
    
    // Ensure user belongs to the team
    if (engagement.teamId.toString() !== req.user.teamId?.toString()) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    res.json(engagement);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});


// ━━ MENTOR-FACING ━━

// @route   GET /api/mentor/engage/requests
// @desc    Get all requests for a mentor
router.get('/requests/all', verifyMentorJWT, async (req, res) => {
  try {
    const engagements = await MentorEngagement.find({ mentorId: req.mentor.id })
      .populate('teamId', 'name hackathonName projectTitle members')
      .populate('leaderId', 'name email avatar')
      .sort({ createdAt: -1 });

    res.json({ engagements });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/mentor/engage/requests/:engagementId
// @desc    Get details of request for mentor
router.get('/requests/:engagementId', verifyMentorJWT, async (req, res) => {
  try {
    const engagement = await MentorEngagement.findById(req.params.engagementId)
      .populate({
        path: 'teamId',
        populate: { path: 'members', select: 'name avatar role' }
      })
      .populate('leaderId', 'name email avatar');

    if (!engagement || engagement.mentorId.toString() !== req.mentor.id.toString()) {
      return res.status(404).json({ error: "Request not found" });
    }

    res.json(engagement);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PATCH /api/mentor/engage/requests/:engagementId/respond
// @desc    Mentor accepts or declines a request
router.patch('/requests/:engagementId/respond', verifyMentorJWT, async (req, res) => {
  try {
    const { action, mentorResponse } = req.body;
    const engagement = await MentorEngagement.findById(req.params.engagementId);

    if (!engagement || engagement.mentorId.toString() !== req.mentor.id.toString()) {
      return res.status(404).json({ error: "Request not found" });
    }

    if (engagement.status !== 'pending') {
      return res.status(400).json({ error: `Request is already ${engagement.status}` });
    }

    engagement.mentorResponse = mentorResponse;
    engagement.respondedAt = Date.now();

    const io = req.app.get('io');

    if (action === 'accept') {
      engagement.status = 'payment_pending';
      
      // Notify team leader via socket if online
      if (io) {
        io.to(`team:${engagement.teamId}`).emit('mentor:request_accepted', {
          engagementId: engagement._id,
          mentorName: req.mentor.name
        });
      }
    } else {
      engagement.status = 'declined';
      
      if (io) {
        io.to(`team:${engagement.teamId}`).emit('mentor:request_declined', {
          engagementId: engagement._id,
          mentorName: req.mentor.name,
          reason: mentorResponse
        });
      }
    }

    await engagement.save();
    res.json(engagement);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
