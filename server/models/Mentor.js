const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { Schema } = mongoose;

const mentorSchema = new Schema({
  // ── Auth (mentors log in separately) ──
  name: { type: String, required: true, trim: true },
  email: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true, 
    trim: true 
  },
  password: { type: String, required: true, minlength: 8 },
  avatar: { type: String },
  phone: { type: String, trim: true },

  // ── Workspace bridge ──
  // Used to grant mentors access to a team's workspace UI after payment
  // by minting a standard user JWT tied to a shadow User record.
  userId: { type: Schema.Types.ObjectId, ref: 'User' },

  // ── Profile (filled after registration) ──
  isProfileComplete: { type: Boolean, default: false },
  headline: { type: String, maxlength: 120 },
  bio: { type: String, maxlength: 800 },
  skills: [{ type: String }],
  expertise: { 
    type: String, 
    enum: ["fullstack","frontend","backend","ml","design",
           "product","devops","blockchain","other"],
    default: "fullstack"
  },
  experience: { type: Number, default: 0 }, // years
  
  hackathonsWon: [{
    name: { type: String },
    year: { type: Number },
    prize: { type: String },
    position: { type: String }  // "1st", "2nd", "Runner-up" etc
  }],
  
  socialLinks: {
    linkedin: { type: String, default: "" },
    github: { type: String, default: "" },
    twitter: { type: String, default: "" },
    portfolio: { type: String, default: "" }
  },

  // ── Marketplace ──
  hourlyRate: { type: Number, default: 0 },  // in INR
  sessionRate: { type: Number, required: true, default: 999 }, // per session INR
  isAvailable: { type: Boolean, default: true },
  isApproved: { type: Boolean, default: true }, // auto-approve for MVP
  isPublished: { type: Boolean, default: false }, // mentor controls visibility

  // ── Stats (computed) ──
  rating: { type: Number, default: 5.0, min: 1, max: 5 },
  totalEarnings: { type: Number, default: 0 },  // INR, lifetime
  totalSessions: { type: Number, default: 0 },

  // ── Notifications ──
  notifications: [{
    type: { 
      type: String, 
      enum: ["team_request","payment_received","request_accepted","request_cancelled","system"] 
    },
    title: { type: String },
    message: { type: String },
    teamId: { type: Schema.Types.ObjectId, ref: "Team" },
    orderId: { type: String },
    isRead: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Pre-save: hash password
mentorSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  
  const rounds = 10;
  const salt = await bcrypt.genSalt(rounds);
  this.password = await bcrypt.hash(this.password, salt);
});

// Method: comparePassword
mentorSchema.methods.comparePassword = async function(candidate) {
  return await bcrypt.compare(candidate, this.password);
};

// Method: addNotification
mentorSchema.methods.addNotification = function(type, title, message, extras = {}) {
  this.notifications.push({
    type,
    title,
    message,
    ...extras
  });
  return this.save();
};

// Virtual: unreadCount
mentorSchema.virtual('unreadCount').get(function() {
  const notifications = Array.isArray(this.notifications) ? this.notifications : [];
  return notifications.filter((n) => !n.isRead).length;
});

module.exports = mongoose.model('Mentor', mentorSchema);
