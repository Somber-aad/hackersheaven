require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Team = require('../models/Team');
const TeamListing = require('../models/TeamListing');

async function seedListings() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/hackersheaven');
    console.log('Connected to DB');

    // Create 3 dummy leaders
    const leaders = [
      { name: 'Alice Smith', email: 'alice@dummy.com', password: 'password123', role: 'leader' },
      { name: 'Bob Jones', email: 'bob@dummy.com', password: 'password123', role: 'leader' },
      { name: 'Charlie Day', email: 'charlie@dummy.com', password: 'password123', role: 'leader' }
    ];

    const dbLeaders = [];
    for (let l of leaders) {
      let user = await User.findOne({ email: l.email });
      if (!user) {
        user = await User.create(l);
      }
      dbLeaders.push(user);
    }

    // Create 3 dummy teams
    const teamsData = [
      {
        name: 'Nexus Tech',
        hackathonName: 'HackIndia 2025',
        inviteCode: 'NEXUS1',
        leaderId: dbLeaders[0]._id,
        members: [dbLeaders[0]._id]
      },
      {
        name: 'Alpha Coders',
        hackathonName: 'HackIndia 2025',
        inviteCode: 'ALPHA1',
        leaderId: dbLeaders[1]._id,
        members: [dbLeaders[1]._id]
      },
      {
        name: 'Byte Builders',
        hackathonName: 'HackIndia 2025',
        inviteCode: 'BYTE01',
        leaderId: dbLeaders[2]._id,
        members: [dbLeaders[2]._id]
      }
    ];

    const dbTeams = [];
    for (let t of teamsData) {
      let team = await Team.findOne({ name: t.name });
      if (!team) {
        team = await Team.create(t);
        let user = await User.findById(t.leaderId);
        user.teamId = team._id;
        await user.save();
      }
      dbTeams.push(team);
    }

    // Create listings
    const listingsData = [
      {
        teamId: dbTeams[0]._id,
        leaderId: dbLeaders[0]._id,
        hackathonName: 'HackIndia 2025',
        hackathonDate: new Date('2025-05-15'),
        description: 'Building an AI powered automated mentor for tech startups. Looking for front-end and ML experts.',
        skillsNeeded: ['React', 'Next.js', 'Python', 'ML'],
        spotsLeft: 2,
        isOpen: true
      },
      {
        teamId: dbTeams[1]._id,
        leaderId: dbLeaders[1]._id,
        hackathonName: 'HackIndia 2025',
        hackathonDate: new Date('2025-05-15'),
        description: 'Creating a decentralized finance application for microloans. We need solid blockchain developers.',
        skillsNeeded: ['Solidity', 'Web3', 'React'],
        spotsLeft: 3,
        isOpen: true
      },
      {
        teamId: dbTeams[2]._id,
        leaderId: dbLeaders[2]._id,
        hackathonName: 'HackIndia 2025',
        hackathonDate: new Date('2025-05-15'),
        description: 'Developing a gamified learning platform for middle schoolers. Need UI/UX designers and unity devs.',
        skillsNeeded: ['UI/UX', 'Figma', 'Unity', 'C#'],
        spotsLeft: 1,
        isOpen: true
      }
    ];

    for (let l of listingsData) {
      const existing = await TeamListing.findOne({ teamId: l.teamId });
      if (!existing) {
        await TeamListing.create(l);
      }
    }

    console.log('Successfully seeded dummy teams and listings!');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seedListings();
