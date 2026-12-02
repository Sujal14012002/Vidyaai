const router = require('express').Router();
const User = require('../models/User');
const { protect, signToken } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../utils/errors');
const v = require('../utils/validate');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function readEmail(value) {
  const email = v.text(value, { name: 'Email', max: 120 }).toLowerCase();
  if (!EMAIL_RE.test(email)) throw new AppError(400, 'Please enter a valid email address.');
  return email;
}

function readPassword(value) {
  const p = v.text(value, { name: 'Password', min: 6, max: 100 });
  return p;
}

router.post('/register', asyncHandler(async (req, res) => {
  const name = v.text(req.body.name, { name: 'Name', min: 2, max: 60 });
  const email = readEmail(req.body.email);
  const password = readPassword(req.body.password);
  const classLevel = v.classLevel(req.body.classLevel);
  const language = v.language(req.body.language);
  if (await User.findOne({ email })) throw new AppError(409, 'An account with this email already exists.');
  const user = await User.create({ name, email, password, classLevel, language });
  res.status(201).json({ token: signToken(user._id), user: user.toPublic() });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const email = readEmail(req.body.email);
  const password = v.text(req.body.password, { name: 'Password', max: 100 });
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matches(password))) throw new AppError(401, 'Email or password is incorrect.');
  res.json({ token: signToken(user._id), user: user.toPublic() });
}));

router.get('/me', protect, (req, res) => res.json({ user: req.user.toPublic() }));

router.put('/me', protect, asyncHandler(async (req, res) => {
  const { name, classLevel, language } = req.body;
  if (name !== undefined) req.user.name = v.text(name, { name: 'Name', min: 2, max: 60 });
  if (classLevel !== undefined) req.user.classLevel = v.classLevel(classLevel);
  if (language !== undefined) req.user.language = v.language(language);
  await req.user.save();
  res.json({ user: req.user.toPublic() });
}));

router.put('/password', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  const current = v.text(req.body.currentPassword, { name: 'Current password', max: 100 });
  if (!(await user.matches(current))) throw new AppError(400, 'Current password is incorrect.');
  user.password = readPassword(req.body.newPassword);
  await user.save();
  res.json({ message: 'Password updated.' });
}));

module.exports = router;
