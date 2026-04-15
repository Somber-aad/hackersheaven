const express = require('express');
const mongoose = require('mongoose');
const Mentor = require('../models/Mentor');

const router = express.Router();

// GET /api/mentors — Public mentor marketplace list
router.get('/', async (req, res) => {
  try {
    const { skill, availability, page = 1, limit = 9 } = req.query;

    const query = { isApproved: true, isPublished: true };
    if (typeof availability === 'string') {
      if (availability === 'true') query.isAvailable = true;
      if (availability === 'false') query.isAvailable = false;
    }

    if (skill) {
      query.skills = { $regex: new RegExp(String(skill), 'i') };
    }

    const skipIndex = (parseInt(String(page), 10) - 1) * parseInt(String(limit), 10);

    const mentors = await Mentor.find(query)
      .select(
        'name avatar headline bio skills hackathonsWon socialLinks rating sessionRate hourlyRate isAvailable expertise experience totalSessions'
      )
      .sort({ rating: -1, createdAt: -1 })
      .skip(skipIndex)
      .limit(parseInt(String(limit), 10))
      .lean();

    return res.status(200).json({ mentors });
  } catch (error) {
    console.error('Fetch mentors error:', error);
    return res.status(500).json({ error: 'Server error fetching mentors' });
  }
});

// GET /api/mentors/:mentorId — Public mentor profile
router.get('/:mentorId', async (req, res) => {
  try {
    const { mentorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(mentorId)) {
      return res.status(400).json({ error: 'Invalid mentorId' });
    }

    const mentor = await Mentor.findOne({ _id: mentorId, isApproved: true, isPublished: true })
      .select(
        'name avatar headline bio skills hackathonsWon socialLinks rating sessionRate hourlyRate isAvailable expertise experience totalSessions'
      )
      .lean();

    if (!mentor) return res.status(404).json({ error: 'Mentor not found' });
    return res.status(200).json({ mentor });
  } catch (error) {
    console.error('Fetch mentor detail error:', error);
    return res.status(500).json({ error: 'Server error fetching mentor' });
  }
});

module.exports = router;
