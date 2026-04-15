const mongoose = require('mongoose');

const featureSchema = new mongoose.Schema({
  title: String,
  description: String
}, { _id: false });

const submissionSchema = new mongoose.Schema({
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true,
    unique: true
  },
  problemStatement: {
    type: String
  },
  solutionSummary: {
    type: String
  },
  features: [featureSchema],
  techStack: [{
    type: String
  }],
  demoLink: {
    type: String
  },
  repoLink: {
    type: String
  },
  videoLink: {
    type: String
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  publicSlug: {
    type: String,
    unique: true,
    sparse: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Submission', submissionSchema);
