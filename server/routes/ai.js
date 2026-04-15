const express = require('express');
const Groq = require('groq-sdk');
const verifyJWT = require('../middleware/auth');
const mongoose = require('mongoose');

const AIChat = require('../models/AIChat');

const router = express.Router();

const MAX_MESSAGES_STORED_PER_CHAT = 500;

function assertTeamAccess(req, res, teamId) {
  const tokenTeamId = req.user?.teamId;
  if (!teamId || !mongoose.Types.ObjectId.isValid(teamId)) {
    res.status(400).json({ error: 'Valid teamId is required' });
    return false;
  }
  if (!tokenTeamId || String(tokenTeamId) !== String(teamId)) {
    res.status(403).json({ error: 'Forbidden' });
    return false;
  }
  return true;
}

function buildTitleFromFirstMessage(text) {
  const cleaned = String(text || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'New chat';
  return cleaned.length > 60 ? `${cleaned.slice(0, 60)}…` : cleaned;
}

// GET /api/ai/chats?teamId=... — list chats for a team (most recent first)
router.get('/chats', verifyJWT, async (req, res) => {
  try {
    const teamId = req.query.teamId || req.user?.teamId;
    if (!assertTeamAccess(req, res, teamId)) return;

    const chats = await AIChat.find({ teamId })
      .sort({ updatedAt: -1 })
      .select({ title: 1, updatedAt: 1, createdAt: 1, 'messages.0': 1 })
      .limit(50)
      .lean();

    res.json({ chats });
  } catch (error) {
    console.error('AI chats list error:', error);
    res.status(500).json({ error: 'Failed to list chats' });
  }
});

// POST /api/ai/chats — create a new chat session
router.post('/chats', verifyJWT, async (req, res) => {
  try {
    const teamId = req.body.teamId || req.user?.teamId;
    if (!assertTeamAccess(req, res, teamId)) return;

    const chat = await AIChat.create({
      teamId,
      createdBy: req.user.id,
      title: 'New chat',
      messages: [],
    });

    res.status(201).json({ chat });
  } catch (error) {
    console.error('AI chat create error:', error);
    res.status(500).json({ error: 'Failed to create chat' });
  }
});

// GET /api/ai/chats/:chatId — fetch a single chat with message history
router.get('/chats/:chatId', verifyJWT, async (req, res) => {
  try {
    const { chatId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return res.status(400).json({ error: 'Invalid chatId' });
    }

    const chat = await AIChat.findById(chatId).lean();
    if (!chat) return res.status(404).json({ error: 'Chat not found' });
    if (!assertTeamAccess(req, res, chat.teamId)) return;

    res.json({ chat });
  } catch (error) {
    console.error('AI chat get error:', error);
    res.status(500).json({ error: 'Failed to load chat' });
  }
});

// POST /api/ai/chat — Stream AI mentor response via SSE
router.post('/chat', verifyJWT, async (req, res) => {
  try {
    const { message, context, chatId: rawChatId, teamId: rawTeamId, history } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const teamId = rawTeamId || req.user?.teamId;
    if (!assertTeamAccess(req, res, teamId)) return;

    let chatId = rawChatId;
    if (chatId && !mongoose.Types.ObjectId.isValid(chatId)) {
      return res.status(400).json({ error: 'Invalid chatId' });
    }

    // Ensure chat exists (or create a new one)
    let chat = null;
    if (chatId) {
      chat = await AIChat.findById(chatId);
      if (!chat) return res.status(404).json({ error: 'Chat not found' });
      if (String(chat.teamId) !== String(teamId)) return res.status(403).json({ error: 'Forbidden' });
    } else {
      chat = await AIChat.create({ teamId, createdBy: req.user.id, title: 'New chat', messages: [] });
      chatId = String(chat._id);
    }

    const projectTitle = context?.projectTitle || 'an unnamed project';
    const problemStatement = context?.problemStatement || 'not specified';

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const systemPrompt = `You are a senior hackathon mentor embedded in HackersHeaven. The team is building: ${projectTitle}. Problem they are solving: ${problemStatement}. Give concise, actionable advice. Max 3 bullet points per response. Focus on: feasibility, demo impact, and what judges care about. Be direct. No filler words.`;

    // Prefer server-stored history; fall back to provided history for backward compatibility
    let safeHistory = [];
    if (Array.isArray(chat.messages) && chat.messages.length) {
      safeHistory = chat.messages
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map((m) => ({ role: m.role, content: m.content.trim() }))
        .filter((m) => m.content)
        .slice(-12);
    } else if (Array.isArray(history)) {
      safeHistory = history
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map((m) => ({ role: m.role, content: m.content.trim() }))
        .filter((m) => m.content)
        .slice(-12);
    }

    // Persist the user message first (even if AI fails)
    const userContent = message.trim();
    const userMessage = { role: 'user', content: userContent, createdAt: new Date() };
    await AIChat.updateOne(
      { _id: chatId, teamId },
      {
        $set: { updatedAt: new Date() },
        $push: {
          messages: {
            $each: [userMessage],
            $slice: -MAX_MESSAGES_STORED_PER_CHAT,
          },
        },
      }
    );

    // If this is the first message in a new chat, set a title
    if (chat.title === 'New chat') {
      await AIChat.updateOne(
        { _id: chatId, teamId, title: 'New chat' },
        { $set: { title: buildTitleFromFirstMessage(userContent) } }
      );
    }

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // Send chatId as the first event so the client can attach future messages
    res.write(`data: ${JSON.stringify({ chatId })}\n\n`);

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        ...safeHistory.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: userContent }
      ],
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      max_tokens: parseInt(process.env.GROQ_MAX_TOKENS, 10) || 500,
      stream: true
    });

    let assistantContent = '';
    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    for await (const chunk of chatCompletion) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        assistantContent += content;
        res.write(`data: ${JSON.stringify({ text: content })}\n\n`);
      }
      if (clientClosed) break;
    }

    // Persist assistant message (even if partial)
    const finalAssistant = assistantContent.trim();
    if (finalAssistant) {
      await AIChat.updateOne(
        { _id: chatId, teamId },
        {
          $set: { updatedAt: new Date() },
          $push: {
            messages: {
              $each: [{ role: 'assistant', content: finalAssistant, createdAt: new Date() }],
              $slice: -MAX_MESSAGES_STORED_PER_CHAT,
            },
          },
        }
      );
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('AI chat error:', error);

    // If headers already sent, end the stream with error
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: 'AI generation failed' })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    } else {
      return res.status(500).json({ error: 'AI service unavailable' });
    }
  }
});

module.exports = router;
