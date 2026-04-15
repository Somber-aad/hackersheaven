const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Mentor = require('../models/Mentor');
const User = require('../models/User');
const MentorEngagement = require('../models/MentorEngagement');
const crypto = require('crypto');
const { verifyMentorJWT } = require('../middleware/mentorAuth');

// Generate JWT for mentor
const generateToken = (mentor) => {
  return jwt.sign(
    { id: mentor._id, email: mentor.email, type: 'mentor' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Generate standard user JWT (same shape as /api/auth)
const generateUserToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      name: user.name,
      teamId: user.teamId || null,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// @route   POST /api/mentor/auth/register
// @desc    Register a new mentor
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Please provide all required fields' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Check if mentor or user exists with this email
    const existingMentor = await Mentor.findOne({ email });
    const existingUser = await User.findOne({ email });

    if (existingMentor || existingUser) {
      return res.status(400).json({ error: 'Email already taken' });
    }

    const mentor = await Mentor.create({
      name,
      email,
      password,
      isProfileComplete: false,
      sessionRate: 999 
    });

    const token = generateToken(mentor);

    res.status(201).json({
      mentor: {
        id: mentor._id,
        name: mentor.name,
        email: mentor.email,
        isProfileComplete: mentor.isProfileComplete
      },
      token
    });
  } catch (err) {
    console.error('Mentor Register Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/mentor/auth/login
// @desc    Login mentor
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password' });
    }

    const mentor = await Mentor.findOne({ email });
    if (!mentor) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await mentor.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken(mentor);

    res.json({
      mentor: {
        id: mentor._id,
        name: mentor.name,
        email: mentor.email,
        isProfileComplete: mentor.isProfileComplete,
        avatar: mentor.avatar
      },
      token
    });
  } catch (err) {
    console.error('Mentor Login Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/mentor/auth/me
// @desc    Get current mentor
router.get('/me', verifyMentorJWT, async (req, res) => {
  try {
    const mentor = await Mentor.findById(req.mentor.id)
      .select('-password')
      .lean();
    
    // Add unreadCount manually since it's a virtual
    const m = await Mentor.findById(req.mentor.id);
    const unreadCount = m.unreadCount;

    res.json({ ...mentor, unreadCount });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/mentor/auth/workspace-token
// @desc    Mint a team workspace (user) token for mentors after successful payment
// @access  Mentor
router.post('/workspace-token', verifyMentorJWT, async (req, res) => {
  try {
    const { engagementId } = req.body || {};
    if (!engagementId || typeof engagementId !== 'string') {
      return res.status(400).json({ error: 'engagementId is required' });
    }

    const engagement = await MentorEngagement.findById(engagementId).lean();
    if (!engagement) {
      return res.status(404).json({ error: 'Engagement not found' });
    }

    if (String(engagement.mentorId) !== String(req.mentor._id)) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (!['paid', 'active', 'completed'].includes(engagement.status)) {
      return res.status(400).json({ error: 'Workspace access is available after payment' });
    }

    // Ensure mentor has a linked shadow user for workspace access
    const mentor = await Mentor.findById(req.mentor._id);
    if (!mentor) {
      return res.status(404).json({ error: 'Mentor not found' });
    }

    let user = null;
    if (mentor.userId) {
      user = await User.findById(mentor.userId);
    }

    if (!user) {
      const shadowEmail = `mentor+${mentor._id.toString()}@hh.local`;
      const randomPassword = crypto.randomBytes(24).toString('hex');
      user = await User.create({
        name: mentor.name,
        email: shadowEmail,
        password: randomPassword,
        avatar: mentor.avatar || undefined,
        teamId: engagement.teamId,
        role: 'member',
        isMentor: true,
      });

      mentor.userId = user._id;
      await mentor.save();
    }

    // Switch workspace context to this team
    user.teamId = engagement.teamId;
    user.isMentor = true;
    if (mentor.avatar && !user.avatar) {
      user.avatar = mentor.avatar;
    }
    if (mentor.name && user.name !== mentor.name) {
      user.name = mentor.name;
    }
    await user.save();

    const token = generateUserToken(user);
    return res.json({
      token,
      teamId: engagement.teamId,
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar || null,
        role: user.role || 'member',
        teamId: user.teamId ? (typeof user.teamId === 'object' ? user.teamId._id : user.teamId) : null,
        isOnline: user.isOnline || false,
        isMentor: true,
      },
    });
  } catch (err) {
    console.error('Mentor workspace-token error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
