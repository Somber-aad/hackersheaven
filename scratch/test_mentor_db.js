const mongoose = require('mongoose');
const Mentor = require('./server/models/Mentor');
require('dotenv').config({ path: './server/.env' });

async function testCreate() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    
    const count = await Mentor.countDocuments({ email: 'test_creation@example.com' });
    if (count > 0) {
      await Mentor.deleteOne({ email: 'test_creation@example.com' });
      console.log('Deleted existing test account');
    }

    const mentor = await Mentor.create({
      name: 'Test Creation',
      email: 'test_creation@example.com',
      password: 'Password123!',
      isProfileComplete: false
    });
    console.log('Mentor created successfully:', mentor._id);
  } catch (err) {
    console.error('Error creating mentor:', err);
  } finally {
    await mongoose.disconnect();
  }
}

testCreate();
