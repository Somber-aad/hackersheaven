const mongoose = require('mongoose');

const channelSchema = new mongoose.Schema({
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['chat', 'doc'],
    required: true
  },
  isPrivate: {
    type: Boolean,
    default: false
  },
  allowedMembers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  docContent: {
    type: String
  },
  // Public doc sharing
  isPublic: {
    type: Boolean,
    default: false,
  },
  publicShareId: {
    type: String,
    unique: true,
    sparse: true,
    index: true,
  },
  description: {
    type: String
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Channel', channelSchema);
