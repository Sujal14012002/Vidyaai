const router = require('express').Router();
const Quiz = require('../models/Quiz');
const Material = require('../models/Material');
const ai = require('../services/ai');
const { tutorSystem, quizPrompt, materialPrompt } = require('../services/prompts');
const { AppError, asyncHandler } = require('../utils/errors');
const v = require('../utils/validate');

function readCommon(req) {
  return {
    topic: v.text(req.body.topic, { name: 'Topic', min: 2, max: 150 }),
    subject: v.text(req.body.subject, { name: 'Subject', max: 40, required: false }) || 'Any subject',
    classLevel: v.classLevel(req.body.classLevel, req.user.classLevel),
    language: v.language(req.body.language, req.user.language),
  };
}

// Validate and normalise questions coming back from the AI.
function cleanQuestions(raw, kind) {
  const list = Array.isArray(raw) ? raw : raw?.questions;
  if (!Array.isArray(list)) return [];
  return list
    .map((q) => {
      const options = Array.isArray(q.options) ? q.options.map((o) => String(o).trim()).filter(Boolean).slice(0, 4) : [];
      const answerIndex = Number(q.answerIndex);
      return {
        question: String(q.question || '').trim(),
        options,
        answerIndex,
        explanation: String(q.explanation || '').trim(),
      };
    })
    .filter((q) => q.question && q.options.length >= 2 && Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && q.answerIndex < q.options.length)
    .filter((q) => kind !== 'mcq' || q.options.length === 4);
}

/* ---------- Quizzes & MCQs ---------- */
router.post('/quizzes', asyncHandler(async (req, res) => {
  const base = readCommon(req);
  const kind = v.oneOf(req.body.kind, ['quiz', 'mcq'], 'Kind', 'quiz');
  const difficulty = v.oneOf(req.body.difficulty, ['easy', 'medium', 'hard'], 'Difficulty', 'medium');
  const count = v.int(req.body.count, { name: 'Number of questions', min: 3, max: 15, fallback: 5 });

  const data = await ai.generateJSON({
    system: tutorSystem({ ...base, language: base.language === 'auto' ? 'en' : base.language }),
    messages: [{ role: 'user', content: quizPrompt({ ...base, difficulty, count, kind }) }],
  });
  const questions = cleanQuestions(data, kind);
  if (questions.length < 2) throw new AppError(502, 'The AI could not build a good quiz this time. Please try again.');

  const quiz = await Quiz.create({ user: req.user._id, kind, difficulty, ...base, questions: questions.slice(0, count) });
  res.status(201).json({ quiz });
}));

router.get('/quizzes', asyncHandler(async (req, res) => {
  const quizzes = await Quiz.find({ user: req.user._id }).select('-questions.explanation').sort({ createdAt: -1 }).limit(50);
  res.json({ quizzes: quizzes.map((q) => ({ ...q.toObject(), questionCount: q.questions.length, questions: undefined })) });
}));

router.get('/quizzes/:id', asyncHandler(async (req, res) => {
  const quiz = await Quiz.findOne({ _id: req.params.id, user: req.user._id });
  if (!quiz) throw new AppError(404, 'Quiz not found.');
  res.json({ quiz });
}));

router.post('/quizzes/:id/attempts', asyncHandler(async (req, res) => {
  const quiz = await Quiz.findOne({ _id: req.params.id, user: req.user._id });
  if (!quiz) throw new AppError(404, 'Quiz not found.');
  const { answers } = req.body;
  if (!Array.isArray(answers) || answers.length !== quiz.questions.length) throw new AppError(400, 'Please answer every question before submitting.');
  // Score on the server so results can't be faked from the browser.
  const results = quiz.questions.map((q, i) => ({ correct: Number(answers[i]) === q.answerIndex, answerIndex: q.answerIndex, explanation: q.explanation }));
  const score = results.filter((r) => r.correct).length;
  quiz.attempts.push({ score, total: quiz.questions.length });
  await quiz.save();
  res.status(201).json({ score, total: quiz.questions.length, results });
}));

router.delete('/quizzes/:id', asyncHandler(async (req, res) => {
  const out = await Quiz.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!out.deletedCount) throw new AppError(404, 'Quiz not found.');
  res.json({ message: 'Quiz deleted.' });
}));

/* ---------- Summaries, explanations, practice questions ---------- */
router.post('/materials', asyncHandler(async (req, res) => {
  const base = readCommon(req);
  const type = v.oneOf(req.body.type, ['summary', 'explanation', 'practice'], 'Type');
  if (!type) throw new AppError(400, 'Type is required.');
  const content = await ai.generate({
    system: tutorSystem(base),
    messages: [{ role: 'user', content: materialPrompt({ ...base, type }) }],
  });
  const material = await Material.create({ user: req.user._id, type, ...base, content });
  res.status(201).json({ material });
}));

router.get('/materials', asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.type) filter.type = req.query.type;
  res.json({ materials: await Material.find(filter).sort({ createdAt: -1 }).limit(50) });
}));

router.delete('/materials/:id', asyncHandler(async (req, res) => {
  const out = await Material.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!out.deletedCount) throw new AppError(404, 'Material not found.');
  res.json({ message: 'Deleted.' });
}));

module.exports = router;
