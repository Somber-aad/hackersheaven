const mongoose = require('mongoose');
const crypto = require('crypto');

const defaultKanbanColumns = () => (
  [
    { id: 'backlog', label: 'To Do' },
    { id: 'inprogress', label: 'In Progress' },
    { id: 'done', label: 'Done' },
  ]
);

const teamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 60
  },
  hackathonName: {
    type: String,
    trim: true
  },
  inviteCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    minlength: 6,
    maxlength: 6
  },
  leaderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  projectTitle: {
    type: String
  },
  projectTagline: {
    type: String
  },
  submissionStatus: {
    type: String,
    enum: ['draft', 'submitted'],
    default: 'draft'
  },
  kanbanColumns: {
    type: [
      {
        id: {
          type: String,
          required: true,
          trim: true,
          maxlength: 40
        },
        label: {
          type: String,
          required: true,
          trim: true,
          maxlength: 40
        }
      }
    ],
    default: defaultKanbanColumns
  },
  hackathonId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hackathon',
    default: null
  },
  deadline: {
    type: Date,
    default: null
  },
  mentors: [{
    mentorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mentor'
    },
    engagementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MentorEngagement'
    }
  }]
}, {
  timestamps: true
});

teamSchema.path('members').validate(function (value) {
  return value.length <= 10;
}, 'Team members cannot exceed 10');

teamSchema.statics.generateInviteCode = function () {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  const randomBytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    result += characters[randomBytes[i] % characters.length];
  }
  return result;
};

module.exports = mongoose.model('Team', teamSchema);
