const router = require('express').Router();
const Chat = require('../models/Chat');
const ai = require('../services/ai');
const { tutorSystem } = require('../services/prompts');
const { AppError, asyncHandler } = require('../utils/errors');
const v = require('../utils/validate');

const HISTORY_LIMIT = 20;

const findOwn = async (req) => {
  const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
  if (!chat) throw new AppError(404, 'Chat not found.');
  return chat;
};

router.get('/', asyncHandler(async (req, res) => {
  const chats = await Chat.find({ user: req.user._id }).select('-messages').sort({ updatedAt: -1 }).limit(100);
  res.json({ chats });
}));

router.post('/', asyncHandler(async (req, res) => {
  const chat = await Chat.create({
    user: req.user._id,
    classLevel: v.classLevel(req.body.classLevel, req.user.classLevel),
    subject: v.text(req.body.subject, { name: 'Subject', max: 40, required: false }) || 'Any subject',
    language: v.language(req.body.language, req.user.language),
  });
  res.status(201).json({ chat });
}));

router.get('/:id', asyncHandler(async (req, res) => res.json({ chat: await findOwn(req) })));

router.patch('/:id', asyncHandler(async (req, res) => {
  const chat = await findOwn(req);
  if (req.body.title !== undefined) chat.title = v.text(req.body.title, { name: 'Title', max: 80 });
  if (req.body.classLevel !== undefined) chat.classLevel = v.classLevel(req.body.classLevel);
  if (req.body.subject !== undefined) chat.subject = v.text(req.body.subject, { name: 'Subject', max: 40 });
  if (req.body.language !== undefined) chat.language = v.language(req.body.language);
  await chat.save();
  res.json({ chat });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const chat = await findOwn(req);
  await chat.deleteOne();
  res.json({ message: 'Chat deleted.' });
}));

router.post('/:id/messages', asyncHandler(async (req, res) => {
  const chat = await findOwn(req);
  const content = v.text(req.body.content, { name: 'Message', max: 2000 });

  const history = chat.messages.slice(-HISTORY_LIMIT).map((m) => ({ role: m.role, content: m.content }));
  const reply = await ai.generate({
    system: tutorSystem({ classLevel: chat.classLevel || req.user.classLevel, subject: chat.subject, language: chat.language }),
    messages: [...history, { role: 'user', content }],
  });

  // Save both turns only after the AI succeeded, so a failed call never leaves a dangling question.
  if (chat.messages.length === 0) chat.title = content.length > 50 ? `${content.slice(0, 47)}...` : content;
  chat.messages.push({ role: 'user', content }, { role: 'assistant', content: reply });
  await chat.save();
  res.status(201).json({ chat, reply: chat.messages[chat.messages.length - 1] });
}));

module.exports = router;
