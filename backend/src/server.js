require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

function checkEnv() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    throw new Error('JWT_SECRET is missing or too short (use 16+ characters). See .env.example.');
  }
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const keyName = provider === 'openai' ? 'OPENAI_API_KEY' : 'GEMINI_API_KEY';
  if (!process.env[keyName]) console.warn(`Warning: ${keyName} is not set - AI features will return an error until you add it.`);
  if (!process.env.CLOUDINARY_CLOUD_NAME) console.warn('Warning: Cloudinary is not configured - uploaded images will be solved but not stored.');
}

async function start() {
  checkEnv();
  await connectDB();
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`API running on http://localhost:${port}`));
}

start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
