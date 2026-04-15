const mongoose = require('mongoose');

const hackathonSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  deadline: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  teams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
  isPublic: { type: Boolean, default: true },
  status: { type: String, enum: ['upcoming', 'ongoing', 'ended'], default: 'upcoming' },
}, { timestamps: true });

// Auto-compute status before save
hackathonSchema.pre('save', function () {
  const now = new Date();
  if (now < this.startDate) this.status = 'upcoming';
  else if (now > this.endDate) this.status = 'ended';
  else this.status = 'ongoing';
});

module.exports = mongoose.model('Hackathon', hackathonSchema);
