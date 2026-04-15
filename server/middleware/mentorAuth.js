const jwt = require('jsonwebtoken');
const Mentor = require('../models/Mentor');

const verifyMentorJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authorization token required' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.type !== 'mentor') {
      return res.status(401).json({ error: 'Invalid token type' });
    }

    const mentor = await Mentor.findById(decoded.id).select('-password');
    if (!mentor) {
      return res.status(401).json({ error: 'Mentor not found' });
    }

    req.mentor = mentor;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

module.exports = { verifyMentorJWT };
