require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');

async function seedMentors() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/hackersheaven');
    console.log('Connected to DB');

    const mentorsData = [
      {
        user: { name: 'Dr. Jane Smith', email: 'jane.mentor@dummy.com', password: 'password123', isMentor: true },
        profile: {
          headline: 'Senior Full-stack Engineer @ TechCorp | 5x Hackathon Winner',
          bio: 'I specialize in scalable architectures and modern frontend frameworks. I enjoy helping teams build user-centric and robust applications.',
          skills: ['React', 'Node.js', 'System Architecture', 'UI/UX'],
          hackathonsWon: [{ name: 'HackMIT', year: 2022, prize: '1st Place Overall' }, { name: 'ETHGlobal', year: 2023, prize: 'Best DeFi Track' }],
          linkedinUrl: 'https://linkedin.com/in/dummy',
          githubUrl: 'https://github.com/dummy',
          isApproved: true,
          isAvailable: true,
          rating: 4.9
        }
      },
      {
         user: { name: 'Alex AI Specialist', email: 'alex.mentor@dummy.com', password: 'password123', isMentor: true },
         profile: {
           headline: 'AI Researcher | Generative AI & NLP Expert',
           bio: 'Passionate about integrating large language models into everyday applications. Let me help you build the smartest hack project.',
           skills: ['Python', 'PyTorch', 'OpenAI', 'LangChain'],
           hackathonsWon: [{ name: 'AI Hackathon SF', year: 2024, prize: 'Grand Prize' }],
           linkedinUrl: 'https://linkedin.com/in/dummy',
           githubUrl: 'https://github.com/dummy',
           isApproved: true,
           isAvailable: true,
           rating: 5.0
         }
       },
       {
         user: { name: 'Diana Designer', email: 'diana.mentor@dummy.com', password: 'password123', isMentor: true },
         profile: {
           headline: 'Lead Product Designer | Creating Beautiful Experiences',
           bio: 'I can help your team turn a messy interface into a beautifully polished, user-friendly prototype that wows the judges.',
           skills: ['Figma', 'UI/UX', 'CSS/Tailwind', 'Framing'],
           hackathonsWon: [{ name: 'Designathon', year: 2023, prize: 'Best Design' }],
           linkedinUrl: 'https://linkedin.com/in/dummy',
           githubUrl: 'https://github.com/dummy',
           isApproved: true,
           isAvailable: true,
           rating: 4.8
         }
       }
    ];

    for (let m of mentorsData) {
      let user = await User.findOne({ email: m.user.email });
      if (!user) {
        user = await User.create(m.user);
      } else {
         user.isMentor = true;
         await user.save();
      }

      const existingProfile = await MentorProfile.findOne({ userId: user._id });
      if (!existingProfile) {
        await MentorProfile.create({
           userId: user._id,
           ...m.profile
        });
      }
    }

    console.log('Successfully seeded dummy mentors!');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seedMentors();
