const mongoose = require('mongoose');
const { Schema } = mongoose;

const teamListingSchema = new Schema({
  teamId:        { type: Schema.Types.ObjectId, ref: "Team", required: true, unique: true },
  leaderId:      { type: Schema.Types.ObjectId, ref: "User", required: true },
  hackathonName: { type: String, required: true, trim: true },
  hackathonDate: { type: Date },
  description:   { type: String, maxlength: 500 },
  skillsNeeded:  [{ type: String }],    // ["React", "ML", "UI/UX"]
  spotsLeft:     { type: Number, default: 3, min: 0, max: 9 },
  isOpen:        { type: Boolean, default: true },
  applications:  [{
    userId:    { type: Schema.Types.ObjectId, ref: "User" },
    message:   { type: String, maxlength: 300 },
    status:    { type: String, enum: ["pending","accepted","rejected"], default: "pending" },
    appliedAt: { type: Date, default: Date.now }
  }],
  createdAt: { type: Date, default: Date.now }
});

teamListingSchema.index({ hackathonName: 1 });
teamListingSchema.index({ skillsNeeded: 1 });

module.exports = mongoose.model("TeamListing", teamListingSchema);
