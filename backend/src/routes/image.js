const router = require('express').Router();
const Solve = require('../models/Solve');
const ai = require('../services/ai');
const cloud = require('../services/cloudinary');
const { tutorSystem, imageInstruction } = require('../services/prompts');
const { upload } = require('../middleware/upload');
const { detectImageType } = require('../utils/imageType');
const { AppError, asyncHandler } = require('../utils/errors');
const v = require('../utils/validate');

router.post('/solve', upload.single('image'), asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError(400, 'Please choose an image to upload.');
  const mimeType = detectImageType(req.file.buffer);
  if (!mimeType) throw new AppError(400, 'This file is not a valid JPG, PNG or WebP image.');

  const note = v.text(req.body.note, { name: 'Note', max: 500, required: false });
  const subject = v.text(req.body.subject, { name: 'Subject', max: 40, required: false }) || 'Any subject';
  const classLevel = v.classLevel(req.body.classLevel, req.user.classLevel);
  const language = v.language(req.body.language, req.user.language);

  // Solve and store in parallel; a storage failure must not block the student's answer.
  const [answer, stored] = await Promise.all([
    ai.generate({
      system: tutorSystem({ classLevel, subject, language }),
      messages: [{ role: 'user', content: imageInstruction(note) }],
      image: { buffer: req.file.buffer, mimeType },
    }),
    cloud.configured()
      ? cloud.uploadBuffer(req.file.buffer).catch((err) => {
          console.warn('Cloudinary upload failed:', err.message);
          return null;
        })
      : Promise.resolve(null),
  ]);

  const solve = await Solve.create({
    user: req.user._id,
    type: 'image',
    question: note,
    subject,
    classLevel,
    language,
    imageUrl: stored?.url || null,
    imagePublicId: stored?.publicId || null,
    answer,
  });
  res.status(201).json({ solve, imageSaved: Boolean(stored) });
}));

module.exports = router;
