const mongoose = require('mongoose');

// One solved question: either typed (doubt) or from an uploaded image.
const solveSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['doubt', 'image'], required: true },
    question: { type: String, default: '' },
    subject: { type: String, default: 'Any subject' },
    classLevel: { type: Number, min: 1, max: 12 },
    language: { type: String, default: 'auto' },
    imageUrl: { type: String, default: null },
    imagePublicId: { type: String, default: null },
    answer: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Solve', solveSchema);
