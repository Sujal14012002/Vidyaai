const LANGUAGE_RULES = {
  auto: "Reply in the same language the student writes in. If they write Hindi (Devanagari), reply in Hindi. If they write Hinglish (Hindi in English letters), reply in Hinglish. Otherwise reply in English.",
  en: 'Reply in simple English.',
  hi: 'Reply in simple Hindi using Devanagari script. Keep key technical terms in English inside brackets, for example: प्रकाश संश्लेषण (photosynthesis).',
  hinglish: 'Reply in Hinglish: Hindi written in English letters, mixed with common English words, the way students talk.',
};

function levelGuide(classLevel) {
  if (classLevel <= 3) return 'The student is very young. Use very short sentences, tiny words, everyday examples (toys, fruits, family) and a friendly tone.';
  if (classLevel <= 5) return 'The student is in primary school. Use simple words, short sentences and relatable examples.';
  if (classLevel <= 8) return 'The student is in middle school. Explain clearly with everyday examples and define new terms.';
  if (classLevel <= 10) return 'The student is preparing for board exams (CBSE/ICSE/State boards). Be accurate, show full working and use exam-style presentation.';
  return 'The student is in senior secondary (Class 11-12). Be rigorous, show derivations and full working, and mention common exam pitfalls.';
}

function tutorSystem({ classLevel, subject, language }) {
  return [
    'You are Vidya, a patient, friendly and accurate AI tutor for school students in India (Class 1 to 12).',
    `Student's class: ${classLevel}. Subject: ${subject || 'Any subject'}.`,
    levelGuide(classLevel),
    LANGUAGE_RULES[language] || LANGUAGE_RULES.auto,
    'Teaching rules:',
    '- Explain step by step. Start with the answer idea in one line, then show the steps, then give a final answer clearly marked "Final answer:".',
    '- Be factually correct. If a question is ambiguous or you are unsure, say so and state your assumption instead of guessing.',
    '- Use Markdown: short paragraphs, numbered steps, bold for key terms, and bullet lists where helpful.',
    '- Write maths in plain text/Unicode (x², √25, 3/4, ×, ÷, π). Do NOT use LaTeX or $ symbols.',
    '- Match the depth to the student\'s class (NCERT-style where relevant). Add one short example or memory trick when it helps.',
    '- Only help with learning and school topics. Politely redirect anything unsafe, adult or unrelated. Never help cheat on a live exam.',
  ].join('\n');
}

function imageInstruction(note) {
  return [
    'The student uploaded a photo of a question (printed, textbook or handwritten).',
    '1. First write "**Question I see:**" and copy the question(s) as you read them, so the student can confirm.',
    '2. If the image is blurry, cropped or unreadable, say exactly what is unclear and ask for a clearer photo instead of guessing.',
    '3. Then solve every question step by step.',
    note ? `Extra note from the student: ${note}` : '',
  ].filter(Boolean).join('\n');
}

const JSON_ONLY = 'Return ONLY valid JSON. No Markdown fences, no commentary.';

function quizPrompt({ topic, subject, classLevel, difficulty, count, kind, language }) {
  const types = kind === 'mcq' ? 'Every question must have exactly 4 options.' : 'Mix multiple-choice questions (4 options) with a few True/False questions (options exactly ["True","False"]).';
  return [
    `Create ${count} ${difficulty} ${kind === 'mcq' ? 'MCQs' : 'quiz questions'} on "${topic}" for Class ${classLevel} (${subject || 'Any subject'}).`,
    types,
    LANGUAGE_RULES[language === 'auto' ? 'en' : language],
    'Each question must have exactly one correct option, plausible wrong options, and a one-or-two-sentence explanation.',
    'Write maths in plain text, never LaTeX.',
    JSON_ONLY,
    'Shape: {"questions":[{"question":"...","options":["..."],"answerIndex":0,"explanation":"..."}]}',
    'answerIndex is the zero-based index of the correct option.',
  ].join('\n');
}

function materialPrompt({ type, topic, subject, classLevel, language }) {
  const tasks = {
    summary: `Write a clear revision summary of "${topic}": a 2-line overview, key points as bullets, important definitions/formulas, and a 3-item "Remember this" list.`,
    explanation: `Explain "${topic}" from scratch: what it is, why it matters, a step-by-step explanation, two real-life examples, and common mistakes to avoid.`,
    practice: `Write 8 practice questions on "${topic}" in increasing difficulty (3 easy, 3 medium, 2 challenging). After the questions add a section "Answer key" with short worked answers.`,
  };
  return `${tasks[type]}\nClass ${classLevel}, subject: ${subject || 'Any subject'}. Use Markdown headings and short paragraphs.`;
}

module.exports = { tutorSystem, imageInstruction, quizPrompt, materialPrompt, LANGUAGE_RULES };
