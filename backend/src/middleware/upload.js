const multer = require('multer');
const { AppError } = require('../utils/errors');
const { detectImageType } = require('../utils/imageType');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) return cb(new AppError(400, 'Only JPG, PNG or WebP images are allowed.'));
    cb(null, true);
  },
});

module.exports = { upload, detectImageType, MAX_BYTES };
