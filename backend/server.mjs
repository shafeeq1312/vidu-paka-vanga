import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { createRequire } from 'node:module';
import { connectDB } from './m34/config/db.js';
import { env, isLiveAiConfigured } from './m34/config/env.js';
import { attachUserContext } from './m34/middleware/authContext.js';
import aiRoutes from './m34/routes/aiRoutes.js';
import enquiryRoutes from './m34/routes/enquiryRoutes.js';
import member3Routes from './m34/routes/member3Routes.js';
import notificationRoutes from './m34/routes/notificationRoutes.js';
import { MOCK_PROPERTIES, MOCK_USERS } from './m34/services/mockData.js';

const require = createRequire(import.meta.url);
const { optionalAuth } = require('./Middleware/auth.js');
const authRoutes = require('./Routers/authRoutes.js');
const userRoutes = require('./Routers/userRoutes.js');
const adminRoutes = require('./Routers/adminRoutes.js');
const propertyRoutes = require('./Routers/propertyRoutes.js');
const member1NotificationRoutes = require('./Routers/notificationRoutes.js');
const { uploadDir } = require('./Middleware/upload.js');
const { notFound, errorHandler } = require('./Middleware/errorHandler.js');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const allowedOrigins = env.clientOrigin.split(',').map((origin) => origin.trim()).filter(Boolean);

// Security headers (XSS/MIME sniffing/clickjacking/referrer protection)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  next();
});

// Lightweight in-memory sliding-window rate limiter
function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now - entry.start > windowMs) hits.delete(key);
    }
  }, windowMs);
  if (typeof cleanupInterval.unref === 'function') cleanupInterval.unref();

  return (req, res, next) => {
    const key = `${req.ip || 'local'}:${req.baseUrl || ''}`;
    const now = Date.now();
    const record = hits.get(key);
    if (!record || now - record.start > windowMs) {
      hits.set(key, { start: now, count: 1 });
      return next();
    }
    record.count += 1;
    if (record.count > max) {
      return res.status(429).json({ success: false, message });
    }
    return next();
  };
}

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: 'Too many authentication attempts. Please try again in a few minutes.',
});

const aiPreviewLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'AI preview rate limit reached. Please wait a few minutes.',
});

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use('/uploads', express.static(env.uploadsDir));
app.use('/uploads', express.static(uploadDir));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    success: true,
    timestamp: new Date().toISOString(),
    module: 'Estate360 property platform',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    ai: {
      provider: isLiveAiConfigured() ? env.aiProvider : 'demo',
      liveAiConfigured: isLiveAiConfigured(),
    },
  });
});

app.get('/api/mock-properties', (_req, res) => {
  res.json({
    success: true,
    note: 'Temporary development mock properties for standalone Member 4 testing.',
    data: MOCK_PROPERTIES,
    users: MOCK_USERS.map(({ id, name, role }) => ({ id, name, role })),
  });
});

app.use('/api', optionalAuth);

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', member1NotificationRoutes);

app.use('/api', member3Routes);
app.use('/api/ai/interior-preview', aiPreviewLimiter);
app.use('/api/ai', attachUserContext, aiRoutes);
app.use('/api', attachUserContext, enquiryRoutes);
app.use('/api/member4/notifications', attachUserContext, notificationRoutes);
app.use('/api/properties', propertyRoutes);

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`[Server] Estate360 API running on http://localhost:${env.port}`);
      console.log(
        `[AI] Live AI configured: ${
          isLiveAiConfigured() ? `YES (${env.aiProvider})` : 'NO (Demo Mode available)'
        }`
      );
    });
  } catch {
    process.exit(1);
  }
}

startServer();
