const express = require('express');
const Channel = require('../models/Channel');
const Message = require('../models/Message');
const User = require('../models/User');
const Team = require('../models/Team');
const verifyJWT = require('../middleware/auth');

const router = express.Router();

const generateShareId = () => {
  // URL-safe, reasonably short
  return require('crypto').randomBytes(18).toString('base64url');
};

// POST /api/channels — Create a new channel
router.post('/', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user.teamId) {
      return res.status(400).json({ error: 'You must be in a team to create a channel' });
    }

    const { name, type, isPrivate, allowedMembers } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Channel name is required' });
    }
    if (!type || !['chat', 'doc'].includes(type)) {
      return res.status(400).json({ error: 'Channel type must be "chat" or "doc"' });
    }

    const channel = await Channel.create({
      teamId: user.teamId,
      name: name.trim(),
      type,
      isPrivate: isPrivate || false,
      allowedMembers: allowedMembers || [],
      createdBy: user._id
    });

    return res.status(201).json({ channel });
  } catch (error) {
    console.error('Create channel error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/channels/:id/doc — Update doc content
router.patch('/:id/doc', verifyJWT, async (req, res) => {
  try {
    const { docContent } = req.body;

    const channel = await Channel.findById(req.params.id);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    if (channel.type !== 'doc') {
      return res.status(400).json({ error: 'This channel is not a doc channel' });
    }

    const user = await User.findById(req.user.id);
    if (!user.teamId || user.teamId.toString() !== channel.teamId.toString()) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    channel.docContent = docContent;
    await channel.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`team:${channel.teamId.toString()}`).emit('doc:updated', {
        channelId: channel._id,
        docContent,
        updatedBy: req.user.id
      });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Update doc error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/channels/:id/public-link — Create/Get public link for a doc
router.post('/:id/public-link', verifyJWT, async (req, res) => {
  try {
    const channel = await Channel.findById(req.params.id);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    if (channel.type !== 'doc') {
      return res.status(400).json({ error: 'Only doc channels can be shared publicly' });
    }

    const user = await User.findById(req.user.id);
    if (!user?.teamId || user.teamId.toString() !== channel.teamId.toString()) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    if (!channel.publicShareId) {
      channel.publicShareId = generateShareId();
    }
    channel.isPublic = true;
    await channel.save();

    return res.status(200).json({ shareId: channel.publicShareId });
  } catch (error) {
    console.error('Create public link error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/channels/:id — Rename a channel (leader only)
router.patch('/:id', verifyJWT, async (req, res) => {
  try {
    const { name } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Channel name is required' });
    }

    const channel = await Channel.findById(req.params.id);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const user = await User.findById(req.user.id);
    if (!user?.teamId || user.teamId.toString() !== channel.teamId.toString()) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const team = await Team.findById(channel.teamId);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    if (team.leaderId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the team leader can rename channels' });
    }

    channel.name = String(name).trim();
    await channel.save();

    return res.status(200).json({ channel });
  } catch (error) {
    console.error('Rename channel error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/channels/:id — Delete a channel (leader only)
router.delete('/:id', verifyJWT, async (req, res) => {
  try {
    const channel = await Channel.findById(req.params.id);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const team = await Team.findById(channel.teamId);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    if (team.leaderId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the team leader can delete channels' });
    }

    await Message.deleteMany({ channelId: channel._id });
    await channel.deleteOne();

    return res.status(200).json({ success: true, message: 'Channel and its messages deleted' });
  } catch (error) {
    console.error('Delete channel error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
