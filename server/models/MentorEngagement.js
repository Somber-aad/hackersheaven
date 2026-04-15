const mongoose = require('mongoose');
const { Schema } = mongoose;

const engagementSchema = new Schema({
  mentorId: { type: Schema.Types.ObjectId, ref: "Mentor", required: true },
  teamId: { type: Schema.Types.ObjectId, ref: "Team", required: true },
  leaderId: { type: Schema.Types.ObjectId, ref: "User", required: true },

  status: {
    type: String,
    enum: ["pending","payment_pending","paid","active",
           "declined","cancelled","completed"],
    default: "pending"
  },

  // What the team needs
  message: { type: String, maxlength: 500 },
  projectTitle: { type: String },
  problemStatement: { type: String, maxlength: 800 },
  hackathonName: { type: String },
  hackathonDate: { type: Date },
  teamSize: { type: Number },
  teamSkills: [String],
  
  // Pricing snapshot at time of engagement
  agreedRate: { type: Number, required: true }, // INR

  // Razorpay payment
  payment: {
    orderId: { type: String },   // Razorpay order_id
    paymentId: { type: String },   // Razorpay payment_id
    signature: { type: String },   // Razorpay signature
    amount: { type: Number },   // paise
    status: { 
      type: String, 
      enum: ["created","paid","failed"],
      default: "created" 
    },
    paidAt: { type: Date }
  },

  // Mentor response
  mentorResponse: { type: String, maxlength: 500 },
  respondedAt: { type: Date }
}, {
  timestamps: true
});

// Indexes for performance
engagementSchema.index({ mentorId: 1, status: 1 });
engagementSchema.index({ teamId: 1, status: 1 });

module.exports = mongoose.model('MentorEngagement', engagementSchema);
