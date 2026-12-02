const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { protect } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim()) }));
app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const limit = (windowMs, max, message) => rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false, message: { message } });
const authLimiter = limit(15 * 60 * 1000, 30, 'Too many attempts. Please try again in a few minutes.');
const aiLimiter = limit(60 * 1000, 20, 'You are asking very quickly. Please wait a minute and try again.');

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/doubt', protect, aiLimiter, require('./routes/doubt'));
app.use('/api/image', protect, aiLimiter, require('./routes/image'));
app.use('/api/chats/:id/messages', aiLimiter);
app.use('/api/chats', protect, require('./routes/chat'));
app.use('/api/learn', protect, (req, res, next) => (req.method === 'POST' ? aiLimiter(req, res, next) : next()), require('./routes/learn'));
app.use('/api', protect, require('./routes/history'));

// In production, serve the built React app from the same server.
const dist = path.join(__dirname, '..', '..', 'frontend', 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
