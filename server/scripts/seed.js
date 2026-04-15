const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);

  const User = require('../models/User');



  for (const t of teammates) {
    const exists = await User.findOne({ email: t.email });
    if (!exists) {
      await User.create({ name: t.name, email: t.email, password: t.password, role: t.role });
      console.log(`Created: ${t.name}`);
    } else {
      console.log(`Already exists: ${t.name}`);
    }
  }

  console.log("Seed complete.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
