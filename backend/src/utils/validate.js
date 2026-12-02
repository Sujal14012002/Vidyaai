const { AppError } = require('./errors');

const CLASS_LEVELS = Array.from({ length: 12 }, (_, i) => i + 1);
const LANGUAGES = ['auto', 'en', 'hi', 'hinglish'];

function text(value, { name, min = 1, max = 2000, required = true } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new AppError(400, `${name} is required.`);
    return '';
  }
  if (typeof value !== 'string') throw new AppError(400, `${name} must be text.`);
  const v = value.trim();
  if (v.length < min) throw new AppError(400, `${name} must be at least ${min} characters.`);
  if (v.length > max) throw new AppError(400, `${name} must be at most ${max} characters.`);
  return v;
}

function classLevel(value, fallback = 6) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  if (!CLASS_LEVELS.includes(n)) throw new AppError(400, 'Class must be a number from 1 to 12.');
  return n;
}

function language(value, fallback = 'auto') {
  if (!value) return fallback;
  if (!LANGUAGES.includes(value)) throw new AppError(400, 'Language must be auto, en, hi or hinglish.');
  return value;
}

function oneOf(value, allowed, name, fallback) {
  if (value === undefined || value === '') return fallback;
  if (!allowed.includes(value)) throw new AppError(400, `${name} must be one of: ${allowed.join(', ')}.`);
  return value;
}

function int(value, { name, min, max, fallback }) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new AppError(400, `${name} must be a whole number from ${min} to ${max}.`);
  return n;
}

module.exports = { text, classLevel, language, oneOf, int, CLASS_LEVELS, LANGUAGES };
