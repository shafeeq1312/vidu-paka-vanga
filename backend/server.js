import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { env, isLiveAiConfigured } from './config/env.js';
import { attachUserContext } from './middleware/authContext.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import aiRoutes from './routes/aiRoutes.js';
import enquiryRoutes from './routes/enquiryRoutes.js';
import member3Routes from './routes/member3Routes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { MOCK_PROPERTIES, MOCK_USERS } from './services/mockData.js';

const app = express();

app.use(
  cors({
    origin: env.clientOrigin.split(',').map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Static serving of uploaded room photos and generated results
app.use('/uploads', express.static(env.uploadsDir));

// Health & AI capability check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    module: 'Estate360 AI - Member 4 (AI Interior Design & Property Enquiry)',
    database:
      mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    ai: {
      provider: isLiveAiConfigured() ? env.aiProvider : 'demo',
      liveAiConfigured: isLiveAiConfigured(),
    },
  });
});

// Temporary mock context endpoint (until Member 1 Auth & Member 2/3 Property integration)
app.get('/api/mock-properties', (_req, res) => {
  res.json({
    success: true,
    note: 'Temporary development mock properties for standalone Member 4 testing.',
    data: MOCK_PROPERTIES,
    users: MOCK_USERS,
  });
});

// Attach dev user context (or Member 1's req.user once integrated)
app.use('/api', attachUserContext);

// Member 4 APIs
app.use('/api/ai', aiRoutes);
app.use('/api', enquiryRoutes);
app.use('/api/notifications', notificationRoutes);

// Member 3 APIs (Location, Map, Nearby Places, 360° & 3D Media)
app.use('/api', member3Routes);

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`[Server] Estate360 Member 4 API running on http://localhost:${env.port}`);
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
