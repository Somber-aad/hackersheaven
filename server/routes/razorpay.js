const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');
const mongoose = require('mongoose');
const MentorEngagement = require('../models/MentorEngagement');
const Mentor = require('../models/Mentor');
const Team = require('../models/Team');
const verifyJWT = require('../middleware/auth');
const { verifyMentorJWT } = require('../middleware/mentorAuth');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// @route   POST /api/payment/create-order
// @desc    Initiate payment for mentor engagement
router.post('/create-order', verifyJWT, async (req, res) => {
  try {
    const { engagementId } = req.body;

    if (!engagementId || typeof engagementId !== 'string' || !mongoose.isValidObjectId(engagementId)) {
      return res.status(400).json({ error: 'Invalid engagementId' });
    }

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return res.status(500).json({ error: 'Razorpay is not configured on the server' });
    }

    if (!req.user?.teamId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const engagement = await MentorEngagement.findById(engagementId);
    if (!engagement) return res.status(404).json({ error: "Engagement not found" });

    if (engagement.status !== 'payment_pending') {
      return res.status(400).json({ error: "Engagement is not in payment pending state" });
    }

    if (engagement.teamId.toString() !== req.user.teamId?.toString()) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    const agreedRate = Number(engagement.agreedRate);
    if (!Number.isFinite(agreedRate) || agreedRate <= 0) {
      return res.status(400).json({ error: 'Invalid engagement rate' });
    }

    const mentor = await Mentor.findById(engagement.mentorId);
    const team = await Team.findById(engagement.teamId);

    if (!mentor) {
      return res.status(400).json({ error: 'Mentor for this engagement was not found' });
    }
    if (!team) {
      return res.status(400).json({ error: 'Team for this engagement was not found' });
    }

    const options = {
      amount: Math.round(agreedRate * 100), // in paise
      currency: process.env.RAZORPAY_CURRENCY || 'INR',
      // Razorpay receipt has a max length of 40 characters
      receipt: `hh_${engagementId.slice(-12)}_${Date.now()}`,
      notes: {
        engagementId: engagementId.toString(),
        teamId: engagement.teamId.toString(),
        mentorId: engagement.mentorId.toString()
      }
    };

    const order = await razorpay.orders.create(options);

    // Backward-compat: older documents might not have the nested object initialized
    if (!engagement.payment) {
      engagement.payment = {};
    }
    engagement.payment.orderId = order.id;
    engagement.payment.amount = order.amount;
    engagement.payment.status = 'created';
    await engagement.save();

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      mentorName: mentor.name,
      teamName: team.name
    });
  } catch (err) {
    const statusCode = err?.statusCode;
    const razorpayDescription = err?.error?.description;
    console.error('Create Order Error:', {
      message: err?.message,
      statusCode,
      razorpayDescription,
    });
    if (razorpayDescription) {
      return res.status(502).json({ error: `Razorpay error: ${razorpayDescription}` });
    }
    return res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/payment/verify
// @desc    Verify Razorpay signature
router.post('/verify', verifyJWT, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, engagementId } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature ||
      !engagementId ||
      typeof engagementId !== 'string' ||
      !mongoose.isValidObjectId(engagementId)
    ) {
      return res.status(400).json({ error: 'Invalid payment verification payload' });
    }

    if (!process.env.RAZORPAY_KEY_SECRET) {
      return res.status(500).json({ error: 'Razorpay is not configured on the server' });
    }

    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSig = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSig !== razorpay_signature) {
      return res.status(400).json({ error: "Invalid payment signature" });
    }

    const engagement = await MentorEngagement.findById(engagementId);
    if (!engagement) return res.status(404).json({ error: "Engagement not found" });

    if (engagement.teamId.toString() !== req.user.teamId?.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (engagement.payment?.orderId && engagement.payment.orderId !== razorpay_order_id) {
      return res.status(400).json({ error: 'Order ID does not match engagement' });
    }
    
    // Idempotency check
    if (engagement.status === 'paid' || engagement.status === 'active') {
       return res.json({ success: true, message: "Payment already processed", engagement });
    }

    // Update engagement
    engagement.status = 'paid';
    engagement.payment.paymentId = razorpay_payment_id;
    engagement.payment.signature = razorpay_signature;
    engagement.payment.amount = engagement.agreedRate * 100;
    engagement.payment.status = 'paid';
    engagement.payment.paidAt = Date.now();
    await engagement.save();

    // Update Mentor stats
    const mentor = await Mentor.findById(engagement.mentorId);
    if (!mentor) {
      return res.status(400).json({ error: 'Mentor for this engagement was not found' });
    }

    const currentEarnings = Number(mentor.totalEarnings || 0);
    const currentSessions = Number(mentor.totalSessions || 0);
    const increment = Number(engagement.agreedRate || 0);
    mentor.totalEarnings = (Number.isFinite(currentEarnings) ? currentEarnings : 0) + (Number.isFinite(increment) ? increment : 0);
    mentor.totalSessions = (Number.isFinite(currentSessions) ? currentSessions : 0) + 1;
    
    // Add notification to mentor
    await mentor.addNotification(
      'payment_received',
      'Payment received',
      `₹${engagement.agreedRate} received from ${engagement.teamSize > 0 ? 'a team' : 'team'}`,
      { orderId: razorpay_payment_id, engagementId: engagement._id }
    );
    await mentor.save();

    // Add mentor to team members (and mentors list)
    const team = await Team.findByIdAndUpdate(engagement.teamId, {
      $push: { 
        mentors: { mentorId: mentor._id, engagementId: engagement._id }
      }
    }, { new: true });

    // Socket emits
    const io = req.app.get('io');
    if (io) {
      // Notify mentor
      io.to(`mentor:${mentor._id}`).emit('mentor:payment_received', {
        engagementId: engagement._id,
        teamName: team.name,
        amount: engagement.agreedRate,
        paymentId: razorpay_payment_id
      });

      // Notify team
      io.to(`team:${team._id}`).emit('mentor:joined_team', {
        mentorId: mentor._id,
        mentorName: mentor.name,
        mentorAvatar: mentor.avatar
      });
    }

    res.json({ success: true, message: "Payment successful. Mentor added to workspace.", engagement });
  } catch (err) {
    console.error('Verify Payment Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/payment/history
// @desc    Mentor payment history
router.get('/history', verifyMentorJWT, async (req, res) => {
  try {
    const history = await MentorEngagement.find({ 
      mentorId: req.mentor.id,
      status: { $in: ['paid', 'active', 'completed'] }
    })
    .populate('teamId', 'name')
    .sort({ 'payment.paidAt': -1 });

    res.json({
      history,
      totalEarnings: req.mentor.totalEarnings,
      totalSessions: req.mentor.totalSessions
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

const webhookHandler = async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers['x-razorpay-signature'];

  const shasum = crypto.createHmac('sha256', secret);
  shasum.update(req.body); // req.body is raw here due to express.raw
  const digest = shasum.digest('hex');

  if (signature !== digest) {
    return res.status(400).json({ error: 'Invalid webhook signature' });
  }

  const event = JSON.parse(req.body.toString());
  
  if (event.event === 'payment.captured') {
    const payment = event.payload.payment.entity;
    const { engagementId } = payment.notes;

    if (engagementId) {
      const engagement = await MentorEngagement.findById(engagementId);
      if (engagement && engagement.status !== 'paid' && engagement.status !== 'active') {
        // Same logic as verify
        engagement.status = 'paid';
        engagement.payment.paymentId = payment.id;
        engagement.payment.amount = payment.amount;
        engagement.payment.status = 'paid';
        engagement.payment.paidAt = Date.now();
        await engagement.save();

        const mentor = await Mentor.findById(engagement.mentorId);
        if (mentor) {
          const currentEarnings = Number(mentor.totalEarnings || 0);
          const currentSessions = Number(mentor.totalSessions || 0);
          const increment = Number(payment.amount || 0) / 100;
          mentor.totalEarnings = (Number.isFinite(currentEarnings) ? currentEarnings : 0) + (Number.isFinite(increment) ? increment : 0);
          mentor.totalSessions = (Number.isFinite(currentSessions) ? currentSessions : 0) + 1;
        }
        await mentor.addNotification('payment_received', 'Payment received via webhook', `₹${payment.amount/100} received`, { orderId: payment.id, engagementId: engagement._id });
        await mentor.save();

        await Team.findByIdAndUpdate(engagement.teamId, {
          $push: { mentors: { mentorId: mentor._id, engagementId: engagement._id } }
        });
      }
    }
  }

  res.json({ status: 'ok' });
};

module.exports = { router, webhookHandler };
