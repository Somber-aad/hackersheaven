const express = require('express');
const Message = require('../models/Message');
const Channel = require('../models/Channel');
const User = require('../models/User');
const verifyJWT = require('../middleware/auth');

const router = express.Router();

// GET /api/messages/:channelId — Get messages for a channel
router.get('/:channelId', verifyJWT, async (req, res) => {
  try {
    const { channelId } = req.params;

    const channel = await Channel.findById(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    // Verify user belongs to the team
    const user = await User.findById(req.user.id);
    if (!user.teamId || user.teamId.toString() !== channel.teamId.toString()) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const messages = await Message.find({ channelId })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('userId', 'name avatar')
      .lean();

    return res.status(200).json({ messages: messages.reverse() });
  } catch (error) {
    console.error('Get messages error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
