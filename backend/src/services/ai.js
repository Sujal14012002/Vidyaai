const { AppError } = require('../utils/errors');

const TIMEOUT_MS = 60000;

function extractJSON(raw) {
  if (!raw) throw new Error('empty');
  let s = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = s.search(/[{[]/);
  if (start > 0) s = s.slice(start);
  const end = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
  if (end !== -1) s = s.slice(0, end + 1);
  return JSON.parse(s);
}

async function httpJSON(url, options) {
  let res;
  try {
    res = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') throw new AppError(504, 'The AI took too long to answer. Please try again.');
    throw new AppError(502, 'Could not reach the AI service. Check your internet connection and try again.');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = body?.error?.message || res.statusText;
    console.error('AI provider error', res.status, detail);
    if (res.status === 429) throw new AppError(429, 'The AI is busy right now. Please wait a moment and try again.');
    if (res.status === 400 || res.status === 413) throw new AppError(422, 'The AI could not process this request. Try rephrasing or using a smaller image.');
    if (res.status === 401 || res.status === 403) throw new AppError(503, 'AI service key is invalid or not allowed. Check the server configuration.');
    throw new AppError(502, 'The AI service had a problem. Please try again.');
  }
  return body;
}

async function callGemini({ system, messages, image, json }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AppError(503, 'AI is not configured. Set GEMINI_API_KEY on the server.');
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const contents = messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  if (image) {
    const last = contents[contents.length - 1];
    last.parts.unshift({ inlineData: { mimeType: image.mimeType, data: image.buffer.toString('base64') } });
  }
  const body = await httpJSON(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      generationConfig: { temperature: json ? 0.5 : 0.4, maxOutputTokens: 4096, ...(json ? { responseMimeType: 'application/json' } : {}) },
    }),
  });
  if (body.promptFeedback?.blockReason) throw new AppError(422, 'I can only help with safe school-related questions. Try asking in a different way.');
  const parts = body.candidates?.[0]?.content?.parts || [];
  const out = parts.map((p) => p.text || '').join('').trim();
  if (!out) throw new AppError(502, 'The AI returned an empty answer. Please try again.');
  return out;
}

async function callOpenAI({ system, messages, image, json }) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new AppError(503, 'AI is not configured. Set OPENAI_API_KEY on the server.');
  const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const msgs = [{ role: 'system', content: system }, ...messages.map((m) => ({ role: m.role, content: m.content }))];
  if (image) {
    const last = msgs[msgs.length - 1];
    last.content = [
      { type: 'text', text: last.content },
      { type: 'image_url', image_url: { url: `data:${image.mimeType};base64,${image.buffer.toString('base64')}` } },
    ];
  }
  const body = await httpJSON(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: msgs,
      temperature: json ? 0.5 : 0.4,
      max_tokens: 4096,
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
  });
  const out = body.choices?.[0]?.message?.content?.trim();
  if (!out) throw new AppError(502, 'The AI returned an empty answer. Please try again.');
  return out;
}

/** messages: [{role:'user'|'assistant', content}] — the last one must be from the user. */
async function generate({ system, messages, image = null, json = false }) {
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  if (provider === 'gemini') return callGemini({ system, messages, image, json });
  if (provider === 'openai') return callOpenAI({ system, messages, image, json });
  throw new AppError(503, `Unknown AI_PROVIDER "${provider}". Use "gemini" or "openai".`);
}

async function generateJSON(args) {
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const raw = await generate({ ...args, json: true });
    try {
      return extractJSON(raw);
    } catch (err) {
      lastErr = err;
    }
  }
  console.error('AI JSON parse failed', lastErr);
  throw new AppError(502, 'The AI sent an answer in the wrong format. Please try again.');
}

module.exports = { generate, generateJSON, extractJSON };
