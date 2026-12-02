const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    options: { type: [String], validate: (v) => v.length >= 2 && v.length <= 4 },
    answerIndex: { type: Number, required: true },
    explanation: { type: String, default: '' },
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: ['quiz', 'mcq'], default: 'quiz' },
    topic: { type: String, required: true },
    subject: { type: String, default: 'Any subject' },
    classLevel: { type: Number, min: 1, max: 12 },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    language: { type: String, default: 'auto' },
    questions: [questionSchema],
    attempts: [{ score: Number, total: Number, takenAt: { type: Date, default: Date.now }, _id: false }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Quiz', quizSchema);
