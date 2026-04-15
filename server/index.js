const path = require('path');

// Load environment variables from server/.env regardless of where the process is started
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');

const connectDB = require('./config/db');

// --- Crash diagnostics (dev-friendly) ---
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

// --- Initialization ---
const app = express();
const server = http.createServer(app);

// --- Socket.io ---
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Export io for use in routes
app.set('io', io);

// Load socket handlers if available
try {
  const socketHandlers = require('./socket/index');
  socketHandlers(io);
} catch (err) {
  console.log('Notice: Socket handlers not fully implemented yet.');
}

// --- Middleware ---
app.use(helmet());
app.use(morgan('dev'));
// Razorpay webhook needs raw body for signature verification
const { webhookHandler } = require('./routes/razorpay');
app.use('/api/payment/webhook', express.raw({ type: 'application/json' }), webhookHandler);

app.use(express.json({ limit: '10mb' }));
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

const apiLimiter = rateLimit({
  windowMs: process.env.RATE_LIMIT_WINDOW_MS ? parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) : 15 * 60 * 1000,
  max: (() => {
    const envMax = process.env.RATE_LIMIT_MAX_REQUESTS ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) : undefined;
    const envDevMax = process.env.RATE_LIMIT_MAX_REQUESTS_DEV ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS_DEV, 10) : undefined;
    const isProd = process.env.NODE_ENV === 'production';
    if (!isProd) return envDevMax || 1000;
    return envMax || 100;
  })(),
  // Don't count CORS preflight requests against the rate limit.
  skip: (req) => req.method === 'OPTIONS',
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many requests from this IP, please try again later.',
  handler: (req, res, next, options) => {
    res.status(options.statusCode).json({ error: options.message });
  },
});
app.use('/api', apiLimiter);

// --- Routes Mount ---
// A helper to safely mock pending routes without breaking the server
const createPlaceholderRouter = (name) => {
  const router = express.Router();
  router.all('{*path}', (req, res) => res.json({ message: `${name} route pending implementation...` }));
  return router;
};

try { app.use('/api/auth', require('./routes/auth')); } catch { app.use('/api/auth', createPlaceholderRouter('Auth')); }
try { app.use('/api/teams', require('./routes/teams')); } catch { app.use('/api/teams', createPlaceholderRouter('Teams')); }
try { app.use('/api/channels', require('./routes/channels')); } catch { app.use('/api/channels', createPlaceholderRouter('Channels')); }
try { app.use('/api/messages', require('./routes/messages')); } catch { app.use('/api/messages', createPlaceholderRouter('Messages')); }
try { app.use('/api/tasks', require('./routes/tasks')); } catch { app.use('/api/tasks', createPlaceholderRouter('Tasks')); }
try { app.use('/api/files', require('./routes/files')); } catch { app.use('/api/files', createPlaceholderRouter('Files')); }
try { app.use('/api/ai', require('./routes/ai')); } catch { app.use('/api/ai', createPlaceholderRouter('AI')); }
try { app.use('/api/submission', require('./routes/submission')); } catch { app.use('/api/submission', createPlaceholderRouter('Submission')); }
try { app.use('/api/vault', require('./routes/vault')); } catch { app.use('/api/vault', createPlaceholderRouter('Vault')); }
try { app.use('/api/explore', require('./routes/explore')); } catch { app.use('/api/explore', createPlaceholderRouter('Explore')); }
try { app.use('/api/mentors', require('./routes/mentors')); } catch { app.use('/api/mentors', createPlaceholderRouter('Mentors')); }
try { app.use('/api/public', require('./routes/public')); } catch { app.use('/api/public', createPlaceholderRouter('Public')); }

// Hackathon routes
app.use('/api/hackathons', require('./routes/hackathons'));
app.use('/api/user', require('./routes/userDashboard'));

// Mentor System Routes
app.use('/api/mentor/auth', require('./routes/mentorAuth'));
app.use('/api/mentor/profile', require('./routes/mentorProfile'));
app.use('/api/mentor/engage', require('./routes/mentorEngagement'));
app.use('/api/mentor/notifications', require('./routes/mentorNotifications'));
app.use('/api/payment', require('./routes/razorpay').router);


// Public judge route (no auth) — mounted from submission router
// NOTE: Judge route is already available under /api/submission/judge/:slug.
// Mounting submission at '/' causes '/:teamId' to hijack unrelated paths.

// --- Health Check ---
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- Connect DB & Start Server ---
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
}).catch(err => {
  console.error("Database connection failed", err);
});

