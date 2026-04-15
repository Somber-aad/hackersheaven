const mongoose = require('mongoose');
const { Schema } = mongoose;

const mentorProfileSchema = new Schema({
  userId:          { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  headline:        { type: String, maxlength: 100 },  
  bio:             { type: String, maxlength: 600 },
  skills:          [String],
  hackathonsWon:   [{ name: String, year: Number, prize: String }],
  linkedinUrl:     { type: String },
  githubUrl:       { type: String },
  isApproved:      { type: Boolean, default: false }, // auto-approve for MVP
  isAvailable:     { type: Boolean, default: true },
  rating:          { type: Number, default: 5.0, min: 1, max: 5 },
  engagements: [{
    teamId:    { type: Schema.Types.ObjectId, ref: "Team" },
    status:    { type: String, enum: ["requested","active","completed"], default: "requested" },
    isFree:    { type: Boolean, default: false }, // true if joined as member
    requestedAt: { type: Date, default: Date.now }
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("MentorProfile", mentorProfileSchema);
