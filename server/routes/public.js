const express = require('express');
const Channel = require('../models/Channel');

const router = express.Router();

// GET /api/public/docs/:shareId — Public doc view (no auth)
router.get('/docs/:shareId', async (req, res) => {
  try {
    const { shareId } = req.params;
    if (!shareId) {
      return res.status(400).json({ error: 'shareId is required' });
    }

    const channel = await Channel.findOne({ publicShareId: shareId, isPublic: true }).lean();
    if (!channel) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (channel.type !== 'doc') {
      return res.status(404).json({ error: 'Document not found' });
    }

    return res.status(200).json({
      id: channel._id,
      name: channel.name,
      docContent: channel.docContent || '',
      updatedAt: channel.updatedAt,
    });
  } catch (error) {
    console.error('Public doc error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
