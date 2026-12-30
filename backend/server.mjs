import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { createRequire } from 'node:module';
import { connectDB } from './config/db.js';
import { env, isLiveAiConfigured } from './config/env.js';
import { attachUserContext } from './middleware/authContext.js';
import aiRoutes from './routes/aiRoutes.js';
import enquiryRoutes from './routes/enquiryRoutes.js';
import member3Routes from './routes/member3Routes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { MOCK_PROPERTIES, MOCK_USERS } from './services/mockData.js';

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
const allowedOrigins = env.clientOrigin.split(',').map((origin) => origin.trim()).filter(Boolean);

const isLocalDevOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(String(origin || ''));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) {
        return callback(null, true);
      }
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
    users: MOCK_USERS,
  });
});

app.use('/api', optionalAuth);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', member1NotificationRoutes);

app.use('/api', member3Routes);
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
