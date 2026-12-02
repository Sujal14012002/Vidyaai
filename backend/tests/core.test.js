const test = require('node:test');
const assert = require('node:assert');
const { extractJSON } = require('../src/services/ai');
const { detectImageType } = require('../src/utils/imageType');
const v = require('../src/utils/validate');

test('extractJSON handles fenced and noisy output', () => {
  assert.deepStrictEqual(extractJSON('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepStrictEqual(extractJSON('Here you go: {"questions":[1]} hope it helps'), { questions: [1] });
  assert.throws(() => extractJSON('not json'));
});

test('detectImageType reads real file signatures', () => {
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(20)]);
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(8)]);
  assert.strictEqual(detectImageType(jpg), 'image/jpeg');
  assert.strictEqual(detectImageType(png), 'image/png');
  assert.strictEqual(detectImageType(webp), 'image/webp');
  assert.strictEqual(detectImageType(Buffer.from('<?php echo 1; ?> padding padding')), null);
});

test('validators accept good input and reject bad input', () => {
  assert.strictEqual(v.classLevel('7'), 7);
  assert.throws(() => v.classLevel(13), /1 to 12/);
  assert.strictEqual(v.language('hi'), 'hi');
  assert.throws(() => v.language('fr'));
  assert.strictEqual(v.text('  hello  ', { name: 'X' }), 'hello');
  assert.throws(() => v.text('', { name: 'X' }), /required/);
  assert.throws(() => v.text('a'.repeat(5), { name: 'X', max: 3 }), /at most/);
  assert.strictEqual(v.int('5', { name: 'N', min: 3, max: 15 }), 5);
  assert.throws(() => v.int('99', { name: 'N', min: 3, max: 15 }));
});

test('generate() calls Gemini with image + system prompt and maps errors', async () => {
  const { generate } = require('../src/services/ai');
  process.env.AI_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'test-key';
  const realFetch = global.fetch;
  let seen;
  global.fetch = async (url, opts) => {
    seen = { url, body: JSON.parse(opts.body), headers: opts.headers };
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Step 1: 2 + 2 = 4' }] } }] }) };
  };
  try {
    const out = await generate({
      system: 'be kind',
      messages: [{ role: 'assistant', content: 'hi' }, { role: 'user', content: 'solve' }],
      image: { buffer: Buffer.from('abc'), mimeType: 'image/png' },
    });
    assert.strictEqual(out, 'Step 1: 2 + 2 = 4');
    assert.strictEqual(seen.headers['x-goog-api-key'], 'test-key');
    assert.strictEqual(seen.body.systemInstruction.parts[0].text, 'be kind');
    assert.strictEqual(seen.body.contents[0].role, 'model');
    assert.strictEqual(seen.body.contents[1].parts[0].inlineData.mimeType, 'image/png');

    global.fetch = async () => ({ ok: false, status: 429, statusText: 'x', json: async () => ({ error: { message: 'quota' } }) });
    await assert.rejects(() => generate({ system: 's', messages: [{ role: 'user', content: 'q' }] }), (e) => e.status === 429);

    delete process.env.GEMINI_API_KEY;
    await assert.rejects(() => generate({ system: 's', messages: [{ role: 'user', content: 'q' }] }), (e) => e.status === 503);
  } finally {
    global.fetch = realFetch;
  }
});

test('generateJSON retries once on bad JSON then succeeds', async () => {
  const { generateJSON } = require('../src/services/ai');
  process.env.AI_PROVIDER = 'openai';
  process.env.OPENAI_API_KEY = 'k';
  const realFetch = global.fetch;
  let calls = 0;
  global.fetch = async () => {
    calls += 1;
    const content = calls === 1 ? 'oops' : '{"questions":[]}';
    return { ok: true, json: async () => ({ choices: [{ message: { content } }] }) };
  };
  try {
    const data = await generateJSON({ system: 's', messages: [{ role: 'user', content: 'q' }] });
    assert.deepStrictEqual(data, { questions: [] });
    assert.strictEqual(calls, 2);
  } finally {
    global.fetch = realFetch;
  }
});
