const mongoose = require('mongoose');

// Generated study material: summary, explanation or practice questions (Markdown).
const materialSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['summary', 'explanation', 'practice'], required: true },
    topic: { type: String, required: true },
    subject: { type: String, default: 'Any subject' },
    classLevel: { type: Number, min: 1, max: 12 },
    language: { type: String, default: 'auto' },
    content: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Material', materialSchema);
