/**
 * Run once: node scripts/migrateHackathon.js
 * Creates a default hackathon and assigns all existing teams to it.
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const mongoose = require('mongoose');
const Hackathon = require('../models/Hackathon');
const Team = require('../models/Team');

async function migrate() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  let defaultHackathon = await Hackathon.findOne({ title: 'Default Hackathon' });
  if (!defaultHackathon) {
    defaultHackathon = await Hackathon.create({
      title: 'Default Hackathon',
      description: 'Auto-created for existing teams',
      startDate: new Date('2025-01-01'),
      endDate: new Date('2026-12-31'),
      isPublic: true,
    });
    console.log('Created default hackathon:', defaultHackathon._id);
  } else {
    console.log('Default hackathon already exists:', defaultHackathon._id);
  }

  const teams = await Team.find({ hackathonId: { $exists: false } });
  console.log(`Found ${teams.length} teams without hackathonId`);

  for (const team of teams) {
    team.hackathonId = defaultHackathon._id;
    await team.save();
    if (!defaultHackathon.teams.includes(team._id)) {
      defaultHackathon.teams.push(team._id);
    }
  }

  await defaultHackathon.save();
  console.log('Migration complete.');
  process.exit(0);
}

migrate().catch(err => { console.error(err); process.exit(1); });
