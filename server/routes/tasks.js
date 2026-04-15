const express = require('express');
const Task = require('../models/Task');
const User = require('../models/User');
const verifyJWT = require('../middleware/auth');

const router = express.Router();

// GET /api/tasks/:teamId — Get all tasks for a team
router.get('/:teamId', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user.teamId || user.teamId.toString() !== req.params.teamId) {
      return res.status(403).json({ error: 'You do not belong to this team' });
    }

    const tasks = await Task.find({ teamId: req.params.teamId })
      .populate('assignee', 'name avatar')
      .populate('createdBy', 'name avatar')
      .sort({ order: 1, createdAt: -1 })
      .lean();

    return res.status(200).json({ tasks });
  } catch (error) {
    console.error('Get tasks error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/tasks — Create a new task
router.post('/', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user.teamId) {
      return res.status(400).json({ error: 'You must be in a team to create tasks' });
    }

    const { title, status, priority, assignee } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    const task = await Task.create({
      teamId: user.teamId,
      title: title.trim(),
      status: status || 'backlog',
      priority: priority || 'medium',
      assignee: assignee || null,
      createdBy: user._id
    });

    const populated = await Task.findById(task._id)
      .populate('assignee', 'name avatar')
      .populate('createdBy', 'name avatar')
      .lean();

    return res.status(201).json({ task: populated });
  } catch (error) {
    console.error('Create task error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/tasks/:id — Update a task
router.patch('/:id', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user.teamId) {
      return res.status(400).json({ error: 'You must be in a team' });
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, teamId: user.teamId },
      { $set: req.body },
      { new: true, runValidators: true }
    )
      .populate('assignee', 'name avatar')
      .populate('createdBy', 'name avatar')
      .lean();

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    return res.status(200).json({ task });
  } catch (error) {
    console.error('Update task error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
