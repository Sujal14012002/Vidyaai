const router = require('express').Router();
const Solve = require('../models/Solve');
const ai = require('../services/ai');
const { tutorSystem } = require('../services/prompts');
const { asyncHandler } = require('../utils/errors');
const v = require('../utils/validate');

router.post('/', asyncHandler(async (req, res) => {
  const question = v.text(req.body.question, { name: 'Question', min: 3, max: 2000 });
  const subject = v.text(req.body.subject, { name: 'Subject', max: 40, required: false }) || 'Any subject';
  const classLevel = v.classLevel(req.body.classLevel, req.user.classLevel);
  const language = v.language(req.body.language, req.user.language);

  const answer = await ai.generate({
    system: tutorSystem({ classLevel, subject, language }),
    messages: [{ role: 'user', content: question }],
  });
  const solve = await Solve.create({ user: req.user._id, type: 'doubt', question, subject, classLevel, language, answer });
  res.status(201).json({ solve });
}));

module.exports = router;
