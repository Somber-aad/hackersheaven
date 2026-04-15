const express = require('express');
const router = express.Router();
const Mentor = require('../models/Mentor');
const { verifyMentorJWT } = require('../middleware/mentorAuth');

// @route   GET /api/mentor/notifications
// @desc    Get mentor notifications
router.get('/', verifyMentorJWT, async (req, res) => {
  try {
    const mentor = await Mentor.findById(req.mentor.id).select('notifications');
    const unreadCount = mentor.notifications.filter(n => !n.isRead).length;
    
    // Sort notifications by date desc
    const sorted = mentor.notifications.sort((a, b) => b.createdAt - a.createdAt);
    
    res.json({ notifications: sorted, unreadCount });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PATCH /api/mentor/notifications/read-all
// @desc    Mark all as read
router.patch('/read-all', verifyMentorJWT, async (req, res) => {
  try {
    await Mentor.updateOne(
      { _id: req.mentor.id },
      { $set: { "notifications.$[].isRead": true } }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PATCH /api/mentor/notifications/:notifId/read
// @desc    Mark single notification as read
router.patch('/:notifId/read', verifyMentorJWT, async (req, res) => {
  try {
    await Mentor.updateOne(
      { _id: req.mentor.id, "notifications._id": req.params.notifId },
      { $set: { "notifications.$.isRead": true } }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
