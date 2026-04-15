require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const Message = require('../models/Message');
const Channel = require('../models/Channel');
const User = require('../models/User');
const verifyJWT = require('../middleware/auth');

const router = express.Router();

// --- Cloudinary Config ---
const CLOUDINARY_CLOUD_NAME = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
const CLOUDINARY_API_KEY = (process.env.CLOUDINARY_API_KEY || '').trim();
const CLOUDINARY_API_SECRET = (process.env.CLOUDINARY_API_SECRET || '').trim();
const CLOUDINARY_AUTH_TOKEN_KEY = (process.env.CLOUDINARY_AUTH_TOKEN_KEY || '').trim();

if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.error('Cloudinary env missing: check CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET');
}

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
});

// If the Cloudinary account has Access Control enabled, downloads require an auth token.
if (CLOUDINARY_AUTH_TOKEN_KEY) {
  cloudinary.config({
    auth_token: {
      key: CLOUDINARY_AUTH_TOKEN_KEY,
    },
  });
}

// --- Multer + Cloudinary Storage ---
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'hackersheaven-files',
    resource_type: 'auto',
    allowed_formats: null, // cloudinary handles all formats with resource_type: auto
    type: 'upload',
    access_mode: 'public'
  }
});

const guessFormat = ({ fileName, fileType, resolvedFormat }) => {
  if (resolvedFormat) return String(resolvedFormat).toLowerCase();

  const name = (fileName || '').toString();
  const ext = name.includes('.') ? name.split('.').pop() : '';
  if (ext) return ext.toLowerCase();

  const mime = (fileType || '').toString().toLowerCase();
  if (mime === 'application/pdf') return 'pdf';
  if (mime === 'text/plain') return 'txt';
  if (mime === 'application/zip' || mime === 'application/x-zip-compressed') return 'zip';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/gif') return 'gif';

  return undefined;
};

const resolveCloudinaryAsset = async ({ publicId, fileType, fileUrl }) => {
  const mime = (fileType || '').toString();
  const isImage = mime.startsWith('image/');
  const isPdf = mime === 'application/pdf';
  const isVideo = mime.startsWith('video/') || mime.startsWith('audio/');

  const resourceTypeCandidates = isImage
    ? ['image']
    : (isVideo ? ['video', 'raw'] : (isPdf ? ['raw', 'image'] : ['raw']));
  // In some Cloudinary accounts, assets are delivered as authenticated/private.
  const deliveryTypeCandidates = ['upload', 'authenticated', 'private'];

  // If URL hints at type, prefer that first.
  if (typeof fileUrl === 'string') {
    if (fileUrl.includes('/authenticated/')) {
      deliveryTypeCandidates.unshift('authenticated');
    } else if (fileUrl.includes('/private/')) {
      deliveryTypeCandidates.unshift('private');
    }
  }

  for (const resource_type of resourceTypeCandidates) {
    for (const type of deliveryTypeCandidates) {
      try {
        const resource = await cloudinary.api.resource(publicId, { resource_type, type });

        // Important: assets can be stored under `type: upload` but still require
        // authenticated delivery via `access_mode: authenticated`.
        const accessMode = resource?.access_mode;
        const resolvedType = accessMode === 'authenticated'
          ? 'authenticated'
          : (accessMode === 'private' ? 'private' : type);

        return {
          resource_type,
          type: resolvedType,
          format: resource?.format || undefined,
          access_mode: accessMode,
        };
      } catch (err) {
        // keep trying other combinations
      }
    }
  }

  // Fallback to a best-effort guess
  return {
    resource_type: isImage ? 'image' : 'raw',
    type: 'upload',
    format: undefined,
    access_mode: undefined,
  };
};

const ALLOWED_MIMES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation'
];

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIMES.includes(file.mimetype) || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('File type not allowed'), false);
    }
  }
});

// POST /api/files/upload — Upload a file to a channel
router.post('/upload', verifyJWT, (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File size exceeds 10MB limit' });
      }
      return res.status(400).json({ error: err.message || 'Upload failed' });
    }

    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file provided' });
      }

      const { channelId } = req.body;
      if (!channelId) {
        return res.status(400).json({ error: 'channelId is required' });
      }

      const channel = await Channel.findById(channelId);
      if (!channel) {
        return res.status(404).json({ error: 'Channel not found' });
      }

      // Create file message
      const message = await Message.create({
        channelId,
        userId: req.user.id,
        content: req.file.originalname || 'File uploaded',
        type: 'file',
        fileUrl: req.file.path, 
        publicId: req.file.filename || req.file.public_id, // Capture public_id
        fileName: req.file.originalname,
        fileType: req.file.mimetype
      });

      const populated = await Message.findById(message._id)
        .populate('userId', 'name avatar')
        .lean();

      // Emit via socket
      const io = req.app.get('io');
      if (io) {
        io.to(`channel:${channelId}`).emit('message:new', populated);
      }

      return res.status(201).json({
        url: req.file.path,
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
        messageId: message._id
      });
    } catch (error) {
      console.error('File upload error:', error);
      return res.status(500).json({ error: 'Server error' });
    }
  });
});

// PATCH /api/files/move/:messageId — Move a file message to another channel
router.patch('/move/:messageId', verifyJWT, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { targetChannelId } = req.body || {};

    if (!targetChannelId) {
      return res.status(400).json({ error: 'targetChannelId is required' });
    }

    const user = await User.findById(req.user.id);
    if (!user?.teamId) {
      return res.status(403).json({ error: 'You do not belong to a team' });
    }

    const message = await Message.findById(messageId);
    if (!message || message.type !== 'file') {
      return res.status(404).json({ error: 'File not found' });
    }

    const currentChannel = await Channel.findById(message.channelId).lean();
    if (!currentChannel || currentChannel.teamId.toString() !== user.teamId.toString()) {
      return res.status(403).json({ error: 'You do not have access to this file' });
    }

    const targetChannel = await Channel.findById(targetChannelId).lean();
    if (!targetChannel || targetChannel.teamId.toString() !== user.teamId.toString()) {
      return res.status(400).json({ error: 'Target channel not found in your team' });
    }

    message.channelId = targetChannelId;
    await message.save();

    return res.status(200).json({
      success: true,
      messageId: message._id,
      fromChannelId: currentChannel._id,
      toChannelId: targetChannel._id,
    });
  } catch (error) {
    console.error('Move file error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/files/:teamId — Get all file messages grouped by channel
router.get('/:teamId', verifyJWT, async (req, res) => {
  try {
    const { teamId } = req.params;

    const user = await User.findById(req.user.id);
    if (!user.teamId || user.teamId.toString() !== teamId) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const channels = await Channel.find({ teamId }).lean();
    const channelIds = channels.map((ch) => ch._id);
    const channelMap = {};
    channels.forEach((ch) => {
      channelMap[ch._id.toString()] = ch.name;
    });

    const fileMessages = await Message.find({
      channelId: { $in: channelIds },
      type: 'file'
    })
      .populate('userId', 'name avatar')
      .sort({ createdAt: -1 })
      .lean();

    // Group by channel name
    const grouped = {};
    fileMessages.forEach((msg) => {
      const channelName = channelMap[msg.channelId.toString()] || 'unknown';
      if (!grouped[channelName]) {
        grouped[channelName] = [];
      }
      grouped[channelName].push({
        id: msg._id,
        channelId: msg.channelId,
        fileUrl: msg.fileUrl,
        fileName: msg.fileName,
        fileType: msg.fileType,
        uploader: msg.userId?.name || 'Unknown',
        uploaderAvatar: msg.userId?.avatar || null,
        uploadedAt: msg.createdAt
      });
    });

    return res.status(200).json({ files: grouped });
  } catch (error) {
    console.error('Get files error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/files/download/:id — Secure Download via Signed Redirect
router.get('/download/:id', verifyJWT, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message || message.type !== 'file' || !message.fileUrl) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Determine publicId
    let publicId = message.publicId;

    // Fallback: Extract publicId from URL if missing (for legacy entries)
    if (!publicId) {
      const parts = message.fileUrl.split('/');
      const uploadIdx = parts.indexOf('upload');
      if (uploadIdx !== -1 && parts.length > uploadIdx + 1) {
        // Skip version if present (v12345)
        const startIdx = parts[uploadIdx + 1].startsWith('v') ? uploadIdx + 2 : uploadIdx + 1;
        const fullIdWithExt = parts.slice(startIdx).join('/');
        publicId = fullIdWithExt.split('.')[0];
      }
    }

    if (!publicId) {
      return res.status(400).json({ error: 'Could not resolve file ID' });
    }

    // Resolve correct Cloudinary delivery type/resource type for this asset
    const resolved = await resolveCloudinaryAsset({
      publicId,
      fileType: message.fileType,
      fileUrl: message.fileUrl,
    });

    if ((process.env.NODE_ENV || 'development') !== 'production') {
      console.log('Download resolved:', {
        messageId: message._id.toString(),
        publicId,
        resource_type: resolved.resource_type,
        type: resolved.type,
        access_mode: resolved.access_mode,
        fileType: message.fileType,
      });
    }

    const format = guessFormat({
      fileName: message.fileName,
      fileType: message.fileType,
      resolvedFormat: resolved.format,
    });

    // Prefer Cloudinary's dedicated download endpoint (works even when transformations/ACL deny).
    // This produces a short-lived URL signed with API_SECRET.
    let finalUrl;
    try {
      finalUrl = cloudinary.utils.private_download_url(publicId, format, {
        resource_type: resolved.resource_type,
        type: resolved.type,
        attachment: true,
        expires_at: Math.floor(Date.now() / 1000) + 60 * 10, // 10 minutes
      });
    } catch (err) {
      // Fallback to transformation URL
      finalUrl = cloudinary.url(publicId, {
        resource_type: resolved.resource_type,
        type: resolved.type,
        sign_url: true,
        flags: 'attachment',
        attachment: message.fileName || true,
        secure: true,
        ...(format ? { format } : {}),
      });

      if (CLOUDINARY_AUTH_TOKEN_KEY) {
        try {
          const token = cloudinary.utils.generate_auth_token({
            url: finalUrl,
            duration: 60 * 10,
          });
          const tokenParam = token.startsWith('__cld_token__=') ? token : `__cld_token__=${token}`;
          finalUrl = `${finalUrl}${finalUrl.includes('?') ? '&' : '?'}${tokenParam}`;
        } catch (e) {
          console.error('Failed to generate Cloudinary auth token:', e.message || e);
        }
      }
    }

    if ((process.env.NODE_ENV || 'development') !== 'production') {
      console.log('Download redirecting (host):', {
        host: (() => {
          try { return new URL(finalUrl).host; } catch { return 'invalid-url'; }
        })(),
      });
    }

    return res.redirect(finalUrl);

  } catch (error) {
    console.error('Download redirect error:', error);
    res.status(500).json({ error: 'Server error during download generation' });
  }
});

module.exports = router;
console.log("Cloudinary:", {
  name: dhprei4gg,
  key: 646424565914714,
  secret: qVI8ynEVYn_z-TAvV3ErZN-DYSE ? "present" : "missing"
});