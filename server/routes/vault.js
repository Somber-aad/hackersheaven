const express = require('express');
const crypto = require('crypto');
const VaultEntry = require('../models/VaultEntry');
const Team = require('../models/Team');
const User = require('../models/User');
const verifyJWT = require('../middleware/auth');

const router = express.Router();

// AES-256-CBC encryption using JWT_SECRET as key source
const ALGORITHM = 'aes-256-cbc';

const deriveKey = () => {
  // Derive a consistent 32-byte key from JWT_SECRET
  return crypto
    .createHash('sha256')
    .update(process.env.JWT_SECRET)
    .digest();
};

const encrypt = (text) => {
  const key = deriveKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return {
    encryptedValue: encrypted,
    iv: iv.toString('hex')
  };
};

const decrypt = (encryptedValue, ivHex) => {
  const key = deriveKey();
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  let decrypted = decipher.update(encryptedValue, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
};

const maskValue = (label) => {
  // Show label but mask the value
  return '••••••••';
};

// Helper: verify team membership (not mentor, not outsider)
const verifyTeamMembership = async (userId, teamId, isMentor) => {
  if (isMentor) return null; // mentors never access vault
  const team = await Team.findById(teamId);
  if (!team || !team.members.some(m => m.toString() === userId)) return null;
  return team;
};

// GET /api/vault/:teamId — List all vault entries (masked values)
router.get('/:teamId', verifyJWT, async (req, res) => {
  try {
    const user = await verifyTeamMembership(req.user.id, req.params.teamId, req.user.isMentor);
    if (!user) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const entries = await VaultEntry.find({ teamId: req.params.teamId })
      .populate('createdBy', 'name avatar')
      .sort({ createdAt: -1 })
      .lean();

    const masked = entries.map((entry) => ({
      id: entry._id,
      label: entry.label,
      value: maskValue(entry.label),
      createdBy: entry.createdBy,
      createdAt: entry.createdAt
    }));

    return res.status(200).json({ entries: masked });
  } catch (error) {
    console.error('Get vault error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/vault/:teamId — Create a new vault entry
router.post('/:teamId', verifyJWT, async (req, res) => {
  try {
    const user = await verifyTeamMembership(req.user.id, req.params.teamId, req.user.isMentor);
    if (!user) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const { label, value } = req.body;

    if (!label || !label.trim()) {
      return res.status(400).json({ error: 'Label is required' });
    }
    if (!value || !value.trim()) {
      return res.status(400).json({ error: 'Value is required' });
    }

    const { encryptedValue, iv } = encrypt(value);

    const entry = await VaultEntry.create({
      teamId: req.params.teamId,
      label: label.trim(),
      encryptedValue,
      iv,
      createdBy: req.user.id
    });

    return res.status(201).json({
      entry: {
        id: entry._id,
        label: entry.label,
        value: maskValue(entry.label),
        createdAt: entry.createdAt
      }
    });
  } catch (error) {
    console.error('Create vault entry error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/vault/:teamId/:entryId — Delete a vault entry (leader only)
router.delete('/:teamId/:entryId', verifyJWT, async (req, res) => {
  try {
    const { teamId, entryId } = req.params;

    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    if (team.leaderId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the team leader can delete vault entries' });
    }

    const entry = await VaultEntry.findOneAndDelete({
      _id: entryId,
      teamId
    });

    if (!entry) {
      return res.status(404).json({ error: 'Vault entry not found' });
    }

    return res.status(200).json({ success: true, message: 'Vault entry deleted' });
  } catch (error) {
    console.error('Delete vault entry error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/vault/:teamId/:entryId/reveal — Reveal a single vault entry value (team members)
router.get('/:teamId/:entryId/reveal', verifyJWT, async (req, res) => {
  try {
    const { teamId, entryId } = req.params;

    const user = await verifyTeamMembership(req.user.id, teamId, req.user.isMentor);
    if (!user) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const entry = await VaultEntry.findOne({ _id: entryId, teamId }).lean();
    if (!entry) {
      return res.status(404).json({ error: 'Vault entry not found' });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ error: 'Server misconfigured (missing JWT_SECRET)' });
    }

    const value = decrypt(entry.encryptedValue, entry.iv);
    return res.status(200).json({ id: entry._id, label: entry.label, value });
  } catch (error) {
    console.error('Reveal vault entry error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
