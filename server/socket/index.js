const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Channel = require('../models/Channel');
const Task = require('../models/Task');

// Debounce tracker for doc saves — keyed by channelId
const docSaveTimers = new Map();
const DOC_SAVE_INTERVAL = 2000;

// Track active user sockets
const userSockets = new Map(); // userId -> socket.id
const mentorSockets = new Map(); // mentorId -> socket.id

const saveDocContent = (channelId, docContent) => {
  if (docSaveTimers.has(channelId)) {
    clearTimeout(docSaveTimers.get(channelId));
  }

  docSaveTimers.set(
    channelId,
    setTimeout(async () => {
      try {
        await Channel.findByIdAndUpdate(channelId, { docContent });
        docSaveTimers.delete(channelId);
      } catch (err) {
        console.error(`Doc save failed for channel ${channelId}:`, err.message);
      }
    }, DOC_SAVE_INTERVAL)
  );
};

const initSocket = (io) => {
  // --- Authentication middleware ---
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user._id.toString();
      socket.teamId = user.teamId ? user.teamId.toString() : null;
      socket.userName = user.name;
      socket.userType = 'user';

      next();
    } catch (err) {
      // Try mentor authentication
      try {
        const mentorToken = socket.handshake.auth.mentorToken;
        if (!mentorToken) return next(new Error('Authentication required'));

        const decoded = jwt.verify(mentorToken, process.env.JWT_SECRET);
        if (decoded.type !== 'mentor') return next(new Error('Invalid mentor token'));

        socket.userId = decoded.id;
        socket.userType = 'mentor';
        socket.userName = 'Mentor'; // Will update on connect if needed
        next();
      } catch (e) {
        return next(new Error('Invalid token'));
      }
    }
  });

  io.on('connection', async (socket) => {
    console.log(`Socket connected: ${socket.userName} (${socket.userId})`);

    // Track user socket
    if (socket.userType === 'mentor') {
        mentorSockets.set(socket.userId, socket.id);
        socket.join(`mentor:${socket.userId}`);
    } else {
        userSockets.set(socket.userId, socket.id);
        // Join personal room so leader receives application notifications
        socket.join(`user_${socket.userId}`);
    }

    // --- Mark user online ---
    try {
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: true,
        lastSeen: new Date()
      });
    } catch (err) {
      console.error('Failed to set user online:', err.message);
    }

    // --- Join team room ---
    if (socket.teamId) {
      socket.join(`team:${socket.teamId}`);

      // Broadcast presence to team
      io.to(`team:${socket.teamId}`).emit('presence:update', {
        userId: socket.userId,
        isOnline: true,
        lastSeen: new Date()
      });
    }

    // Track current channel to leave on switch
    let currentChannelRoom = null;

    // ==========================================
    // 0. team:join (reconnection / explicit join)
    // ==========================================
    socket.on('team:join', (data) => {
      const tid = typeof data === 'string' ? data : data?.teamId;
      if (!tid) return;
      socket.join(`team:${tid}`);
      socket.teamId = tid;
    });

    // ==========================================
    // 1. channel:join
    // ==========================================
    socket.on('channel:join', async (data) => {
      const channelId = typeof data === 'string' ? data : data?.channelId;
      if (!channelId) return;
      try {
        // Leave previous channel room if any
        if (currentChannelRoom) {
          socket.leave(currentChannelRoom);
        }

        currentChannelRoom = `channel:${channelId}`;
        socket.join(currentChannelRoom);

        // Fetch last 50 messages with user details
        const messages = await Message.find({ channelId })
          .sort({ createdAt: -1 })
          .limit(50)
          .populate('userId', 'name avatar')
          .lean();

        // Send in chronological order
        socket.emit('channel:history', {
          channelId,
          messages: messages.reverse()
        });
      } catch (err) {
        console.error('channel:join error:', err.message);
        socket.emit('error:channel', { message: 'Failed to join channel' });
      }
    });

    // ==========================================
    // 2. message:send
    // ==========================================
    socket.on('message:send', async ({ channelId, content, type }) => {
      try {
        if (!content || !content.trim()) return;

        const message = await Message.create({
          channelId,
          userId: socket.userId,
          content: content.trim(),
          type: type || 'text'
        });

        const populated = await Message.findById(message._id)
          .populate('userId', 'name avatar')
          .lean();

        io.to(`channel:${channelId}`).emit('message:new', populated);
      } catch (err) {
        console.error('message:send error:', err.message);
        socket.emit('error:message', { message: 'Failed to send message' });
      }
    });

    // ==========================================
    // 3. message:react
    // ==========================================
    socket.on('message:react', async ({ messageId, emoji }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        const existingReaction = message.reactions.find((r) => r.emoji === emoji);

        if (existingReaction) {
          const userIndex = existingReaction.users.findIndex(
            (u) => u.toString() === socket.userId
          );

          if (userIndex > -1) {
            // Remove user's reaction
            existingReaction.users.splice(userIndex, 1);
            // Remove the emoji entry entirely if no users left
            if (existingReaction.users.length === 0) {
              message.reactions = message.reactions.filter((r) => r.emoji !== emoji);
            }
          } else {
            // Add user to existing reaction
            existingReaction.users.push(socket.userId);
          }
        } else {
          // Create new reaction entry
          message.reactions.push({ emoji, users: [socket.userId] });
        }

        await message.save();

        const updated = await Message.findById(messageId)
          .populate('userId', 'name avatar')
          .populate('reactions.users', 'name avatar')
          .lean();

        io.to(`channel:${message.channelId.toString()}`).emit('message:updated', updated);
      } catch (err) {
        console.error('message:react error:', err.message);
        socket.emit('error:message', { message: 'Failed to react to message' });
      }
    });

    // ==========================================
    // 4. doc:update
    // ==========================================
    socket.on('doc:update', ({ channelId, docContent }) => {
      try {
        // Broadcast to everyone in the channel EXCEPT the sender
        socket.broadcast.to(`channel:${channelId}`).emit('doc:updated', {
          channelId,
          docContent,
          updatedBy: socket.userId
        });

        // Debounced save to DB
        saveDocContent(channelId, docContent);
      } catch (err) {
        console.error('doc:update error:', err.message);
        socket.emit('error:doc', { message: 'Failed to update document' });
      }
    });

    // ==========================================
    // 5. task:create
    // ==========================================
    socket.on('task:create', async ({ title, status, priority, assignee }) => {
      try {
        if (!socket.teamId) return;
        if (!title || !title.trim()) return;

        const task = await Task.create({
          teamId: socket.teamId,
          title: title.trim(),
          status: status || 'backlog',
          priority: priority || 'medium',
          assignee: assignee || null,
          createdBy: socket.userId
        });

        const populated = await Task.findById(task._id)
          .populate('assignee', 'name avatar')
          .populate('createdBy', 'name avatar')
          .lean();

        io.to(`team:${socket.teamId}`).emit('task:new', populated);
      } catch (err) {
        console.error('task:create error:', err.message);
        socket.emit('error:task', { message: 'Failed to create task' });
      }
    });

    // ==========================================
    // 6. task:update
    // ==========================================
    socket.on('task:update', async ({ taskId, updates }) => {
      try {
        if (!socket.teamId) return;

        const task = await Task.findOneAndUpdate(
          { _id: taskId, teamId: socket.teamId },
          { $set: updates },
          { new: true, runValidators: true }
        )
          .populate('assignee', 'name avatar')
          .populate('createdBy', 'name avatar')
          .lean();

        if (!task) return;

        io.to(`team:${socket.teamId}`).emit('task:updated', task);
      } catch (err) {
        console.error('task:update error:', err.message);
        socket.emit('error:task', { message: 'Failed to update task' });
      }
    });

    // ==========================================
    // 7. task:reorder
    // ==========================================
    socket.on('task:reorder', async ({ taskId, newStatus, newOrder }) => {
      try {
        if (!socket.teamId) return;

        const task = await Task.findOneAndUpdate(
          { _id: taskId, teamId: socket.teamId },
          { $set: { status: newStatus, order: newOrder } },
          { new: true, runValidators: true }
        )
          .populate('assignee', 'name avatar')
          .populate('createdBy', 'name avatar')
          .lean();

        if (!task) return;

        io.to(`team:${socket.teamId}`).emit('task:reordered', task);
      } catch (err) {
        console.error('task:reorder error:', err.message);
        socket.emit('error:task', { message: 'Failed to reorder task' });
      }
    });

    // ==========================================
    // 8. task:delete
    // ==========================================
    socket.on('task:delete', async ({ taskId }) => {
      try {
        if (!socket.teamId) return;

        const task = await Task.findOneAndDelete({ _id: taskId, teamId: socket.teamId });
        if (!task) return;

        io.to(`team:${socket.teamId}`).emit('task:deleted', { taskId });
      } catch (err) {
        console.error('task:delete error:', err.message);
        socket.emit('error:task', { message: 'Failed to delete task' });
      }
    });

    // ==========================================
    // 9. presence:ping
    // ==========================================
    socket.on('presence:ping', async () => {
      try {
        const now = new Date();
        await User.findByIdAndUpdate(socket.userId, { lastSeen: now });

        if (socket.teamId) {
          io.to(`team:${socket.teamId}`).emit('presence:update', {
            userId: socket.userId,
            isOnline: true,
            lastSeen: now
          });
        }
      } catch (err) {
        console.error('presence:ping error:', err.message);
      }
    });

    // ==========================================
    // 10. disconnect
    // ==========================================
    socket.on('disconnect', async () => {
      console.log(`Socket disconnected: ${socket.userName} (${socket.userId})`);

      // Remove from maps
      userSockets.delete(socket.userId);
      mentorSockets.delete(socket.userId);

      try {
        const now = new Date();
        await User.findByIdAndUpdate(socket.userId, {
          isOnline: false,
          lastSeen: now
        });

        if (socket.teamId) {
          io.to(`team:${socket.teamId}`).emit('presence:update', {
            userId: socket.userId,
            isOnline: false,
            lastSeen: now
          });
        }
      } catch (err) {
        console.error('disconnect cleanup error:', err.message);
      }
    });
  });

  // Export for routes
  io.userSockets = userSockets;
  io.mentorSockets = mentorSockets;
};

module.exports = initSocket;
