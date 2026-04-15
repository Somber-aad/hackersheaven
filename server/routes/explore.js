const express = require('express');
const TeamListing = require('../models/TeamListing');
const Team = require('../models/Team');
const User = require('../models/User');
const Channel = require('../models/Channel');
const verifyJWT = require('../middleware/auth');

const router = express.Router();

// GET /api/explore/listings/me — Get team leader's own listing
router.get('/listings/me', verifyJWT, async (req, res) => {
  try {
    // Accept explicit teamId from query, fall back to user.teamId
    const teamId = req.query.teamId || req.user.teamId;
    if (!teamId) {
      return res.status(404).json({ error: 'No team found for user' });
    }
    const listing = await TeamListing.findOne({ teamId })
      .populate('applications.userId', 'name avatar email');
    return res.status(200).json({ listing });
  } catch (error) {
    console.error('Fetch my listing error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/explore/listings — Public route to fetch active team listings
router.get('/listings', async (req, res) => {
  try {
    const { hackathon, skill, page = 1, limit = 12 } = req.query;
    
    let query = { isOpen: true };

    if (hackathon) {
      query.hackathonName = { $regex: new RegExp(hackathon, 'i') };
    }

    if (skill) {
      // Assuming a simple exact match or case-insensitive regex for skills
      query.skillsNeeded = { $regex: new RegExp(skill, 'i') };
    }

    const skipIndex = (parseInt(page) - 1) * parseInt(limit);

    const listings = await TeamListing.find(query)
      .sort({ createdAt: -1 })
      .skip(skipIndex)
      .limit(parseInt(limit))
      .populate('leaderId', 'name avatar')
      .populate('teamId', 'name hackathonName members');

    return res.status(200).json({ listings });
  } catch (error) {
    console.error('Fetch listings error:', error);
    return res.status(500).json({ error: 'Server error fetching listings' });
  }
});

// POST /api/explore/listings — Create or update team listing (Leader only)
router.post('/listings', verifyJWT, async (req, res) => {
  try {
    const { hackathonName, hackathonDate, description, skillsNeeded, spotsLeft, isOpen, teamId } = req.body;

    if (!hackathonName || !hackathonName.trim()) {
      return res.status(400).json({ error: 'Hackathon name is required' });
    }

    // Use provided teamId or fall back to user's current teamId
    const resolvedTeamId = teamId || req.user.teamId;
    if (!resolvedTeamId) {
      return res.status(403).json({ error: 'You must be in a team to create a listing' });
    }

    const team = await Team.findOne({ _id: resolvedTeamId, members: req.user.id });
    if (!team) {
      return res.status(403).json({ error: 'Team not found or you are not a member' });
    }

    if (team.leaderId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only team leaders can manage team listings' });
    }

    let listing = await TeamListing.findOne({ teamId: team._id });

    if (listing) {
      listing.hackathonName = hackathonName;
      listing.hackathonDate = hackathonDate;
      listing.description = description;
      listing.skillsNeeded = skillsNeeded;
      listing.spotsLeft = spotsLeft;
      if (typeof isOpen === 'boolean') listing.isOpen = isOpen;
      await listing.save();
    } else {
      listing = await TeamListing.create({
        teamId: team._id,
        leaderId: team.leaderId,
        hackathonName,
        hackathonDate,
        description,
        skillsNeeded: skillsNeeded || [],
        spotsLeft: spotsLeft || 3,
        isOpen: typeof isOpen === 'boolean' ? isOpen : true
      });
    }

    return res.status(201).json({ listing });
  } catch (error) {
    console.error('Create listing error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/explore/listings/:listingId/apply — Apply to a team
router.post('/listings/:listingId/apply', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const { message } = req.body;
    
    const listing = await TeamListing.findById(req.params.listingId);
    if (!listing || !listing.isOpen) {
      return res.status(404).json({ error: 'Listing not found or closed' });
    }

    if (user.teamId) {
      if (listing.teamId.toString() === user.teamId.toString()) {
        return res.status(400).json({ error: "You cannot apply to your own team's listing." });
      }
      // multi-team allowed — no block
    }

    // Check if user already applied
    const alreadyApplied = listing.applications.some(app => app.userId.toString() === user._id.toString());
    if (alreadyApplied) {
      return res.status(400).json({ error: 'You have already applied to this team.' });
    }

    listing.applications.push({
      userId: user._id,
      message: message || '',
      status: 'pending'
    });

    await listing.save();

    // Emit event to leader
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${listing.leaderId.toString()}`).emit('new:application', {
        applicant: { _id: user._id, name: user.name, avatar: user.avatar },
        listingId: listing._id,
        message
      });
    }

    return res.status(200).json({ success: true, message: 'Application sent' });
  } catch (error) {
    console.error('Apply to listing error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/explore/listings/:listingId/join — Join a team directly from an open listing
router.post('/listings/:listingId/join', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    const listing = await TeamListing.findById(req.params.listingId);
    if (!listing || !listing.isOpen) {
      return res.status(404).json({ error: 'Listing not found or closed' });
    }

    // Check if already a member of this specific team
    const targetTeam = await Team.findById(listing.teamId);
    if (!targetTeam) return res.status(404).json({ error: 'Team not found' });

    if (targetTeam.members.some((m) => m.toString() === user._id.toString())) {
      return res.status(400).json({ error: "You're already a member of this team" });
    }

    if (targetTeam.members.length >= 10) {
      return res.status(400).json({ error: 'Team is full (maximum 10 members)' });
    }

    if (listing.spotsLeft <= 0) {
      return res.status(400).json({ error: 'Team is full' });
    }

    targetTeam.members.push(user._id);
    await targetTeam.save();

    await User.findByIdAndUpdate(user._id, {
      $addToSet: { teamIds: targetTeam._id },
      teamId: targetTeam._id,
      role: 'member'
    });

    listing.spotsLeft = Math.max(0, listing.spotsLeft - 1);
    if (listing.spotsLeft === 0) listing.isOpen = false;
    await listing.save();

    const channels = await Channel.find({ teamId: targetTeam._id });

    return res.status(200).json({
      team: targetTeam,
      channels,
      user: {
        id: user._id, _id: user._id, name: user.name, email: user.email,
        avatar: user.avatar || null, role: 'member', teamId: targetTeam._id,
      },
    });
  } catch (error) {
    console.error('Join listing error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/explore/listings/:listingId/applications/:appId — Accept/Reject application
router.patch('/listings/:listingId/applications/:appId', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const { status } = req.body; // 'accepted' or 'rejected'

    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const listing = await TeamListing.findById(req.params.listingId);
    if (!listing) return res.status(404).json({ error: 'Listing not found' });

    if (listing.leaderId.toString() !== user._id.toString()) {
      return res.status(403).json({ error: 'Only team leader can manage applications' });
    }

    const application = listing.applications.id(req.params.appId);
    if (!application) return res.status(404).json({ error: 'Application not found' });

    // Handle acceptance
    if (status === 'accepted' && application.status !== 'accepted') {
      const applicant = await User.findById(application.userId);
      if (!applicant) return res.status(404).json({ error: 'Applicant account no longer exists' });
      
      if (applicant.teamId) {
        // multi-team allowed — just add them directly
      }

      const team = await Team.findById(listing.teamId);
      if (team.members.length >= 10) {
         return res.status(400).json({ error: 'Team is full (maximum 10 members)' });
      }

      // Add to team
      team.members.push(applicant._id);
      await team.save();

      await User.findByIdAndUpdate(applicant._id, {
        $addToSet: { teamIds: team._id },
        teamId: team._id,
        role: 'member'
      });

      application.status = 'accepted';
      listing.spotsLeft = Math.max(0, listing.spotsLeft - 1);
      
      if (listing.spotsLeft === 0) {
        listing.isOpen = false;
      }

      // Automatically reject others if team becomes full? 
      // For now, let's keep it simple.

      const io = req.app.get('io');
      if (io) {
        io.to(`user_${applicant._id.toString()}`).emit('application:accepted', {
          teamId: team._id,
          teamName: team.name
        });
      }
    } else {
      application.status = 'rejected';
    }

    await listing.save();
    return res.status(200).json({ success: true, application });

  } catch (error) {
    console.error('Update application error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/explore/listings/:listingId — Soft delete listing
router.delete('/listings/:listingId', verifyJWT, async (req, res) => {
  try {
    const listing = await TeamListing.findById(req.params.listingId);
    if (!listing) return res.status(404).json({ error: 'Listing not found' });

    if (listing.leaderId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only team leader can manage listing' });
    }

    listing.isOpen = false;
    await listing.save();

    return res.status(200).json({ success: true, message: 'Listing closed successfully' });
  } catch (error) {
    console.error('Close listing error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
