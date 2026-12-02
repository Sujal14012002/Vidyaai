const router = require('express').Router();
const Solve = require('../models/Solve');
const Chat = require('../models/Chat');
const Quiz = require('../models/Quiz');
const cloud = require('../services/cloudinary');
const { AppError, asyncHandler } = require('../utils/errors');

router.get('/history', asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (['doubt', 'image'].includes(req.query.type)) filter.type = req.query.type;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = 15;
  const [items, total] = await Promise.all([
    Solve.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Solve.countDocuments(filter),
  ]);
  res.json({ items, page, pages: Math.max(1, Math.ceil(total / limit)), total });
}));

router.delete('/history/:id', asyncHandler(async (req, res) => {
  const item = await Solve.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!item) throw new AppError(404, 'Item not found.');
  await cloud.destroy(item.imagePublicId);
  res.json({ message: 'Deleted.' });
}));

router.get('/stats', asyncHandler(async (req, res) => {
  const user = req.user._id;
  const [doubts, images, chats, quizzes, recent] = await Promise.all([
    Solve.countDocuments({ user, type: 'doubt' }),
    Solve.countDocuments({ user, type: 'image' }),
    Chat.countDocuments({ user }),
    Quiz.find({ user }).select('attempts topic'),
    Solve.find({ user }).sort({ createdAt: -1 }).limit(5).select('type question answer subject createdAt'),
  ]);
  const attempts = quizzes.flatMap((q) => q.attempts);
  const average = attempts.length
    ? Math.round((attempts.reduce((sum, a) => sum + a.score / a.total, 0) / attempts.length) * 100)
    : null;
  res.json({ doubts, images, chats, quizzes: quizzes.length, attempts: attempts.length, averageScore: average, recent });
}));

module.exports = router;
