const express = require('express');
const router = express.Router();
const Mentor = require('../models/Mentor');
const { verifyMentorJWT } = require('../middleware/mentorAuth');

// @route   GET /api/mentor/profile
// @desc    Get current mentor profile
router.get('/', verifyMentorJWT, async (req, res) => {
  try {
    const mentor = await Mentor.findById(req.mentor.id).select('-password');
    res.json(mentor);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PATCH /api/mentor/profile
// @desc    Update mentor profile
router.patch('/', verifyMentorJWT, async (req, res) => {
  try {
    const updates = req.body;
    
    // Protected fields that shouldn't be updated via this endpoint
    const protectedFields = [
      '_id',
      'id',
      '__v',
      'createdAt',
      'updatedAt',
      'unreadCount',
      'email',
      'password',
      'isApproved',
      'isPublished',
      'isProfileComplete',
      'totalEarnings',
      'totalSessions',
      'rating',
      'notifications',
    ];
    protectedFields.forEach(field => delete updates[field]);

    const mentor = await Mentor.findByIdAndUpdate(
      req.mentor.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    // Check if profile is complete
    const requiredFields = ['headline', 'bio', 'skills', 'sessionRate'];
    const hasRequired = requiredFields.every(field => {
      const val = mentor[field];
      if (Array.isArray(val)) return val.length > 0;
      return !!val;
    });

    // Also check for at least one social link
    const hasSocial = mentor.socialLinks && Object.values(mentor.socialLinks).some(link => !!link);

    if (hasRequired && hasSocial && !mentor.isProfileComplete) {
      mentor.isProfileComplete = true;
      await mentor.save();
    } else if ((!hasRequired || !hasSocial) && mentor.isProfileComplete) {
      mentor.isProfileComplete = false;
      await mentor.save();
    }

    res.json(mentor);
  } catch (err) {
    console.error('Update Profile Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/mentor/profile/publish
// @desc    Go live on marketplace
router.post('/publish', verifyMentorJWT, async (req, res) => {
  try {
    const mentor = await Mentor.findById(req.mentor.id);
    
    if (!mentor.isProfileComplete) {
      return res.status(400).json({ error: "Complete your profile before publishing" });
    }

    mentor.isPublished = true;
    mentor.isAvailable = true;
    await mentor.save();

    res.json({ success: true, message: "You are now live on the marketplace" });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/mentor/profile/unpublish
// @desc    Take profile off marketplace
router.post('/unpublish', verifyMentorJWT, async (req, res) => {
  try {
    const mentor = await Mentor.findById(req.mentor.id);
    mentor.isPublished = false;
    mentor.isAvailable = false;
    await mentor.save();

    res.json({ success: true, message: "Profile unpublished" });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/mentor/profile/marketplace
// @desc    List all published mentors
// @access  Public
router.get('/marketplace', async (req, res) => {
  try {
    const { expertise, skills, search } = req.query;
    let query = { isPublished: true };

    if (expertise && expertise !== 'All') {
      query.expertise = expertise;
    }

    if (skills) {
      const skillsArray = Array.isArray(skills) ? skills : [skills];
      query.skills = { $in: skillsArray };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { headline: { $regex: search, $options: 'i' } },
        { bio: { $regex: search, $options: 'i' } }
      ];
    }

    const mentors = await Mentor.find(query)
      .select('name avatar headline expertise skills sessionRate reviews rating isAvailable')
      .sort({ rating: -1, totalSessions: -1 });

    res.json(mentors);
  } catch (err) {
    console.error('Marketplace List Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/mentor/profile/marketplace/:id
// @desc    Get mentor detail for marketplace
// @access  Public
router.get('/marketplace/:id', async (req, res) => {
  try {
    const mentor = await Mentor.findById(req.params.id)
      .select('name avatar headline bio expertise skills sessionRate socialLinks hackathonWins reviews rating isAvailable isPublished');
    
    if (!mentor || !mentor.isPublished) {
      return res.status(404).json({ error: "Mentor not found" });
    }

    res.json(mentor);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
