// Environment loader with override so .env updates take effect immediately on reload.
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env'), override: true });
dotenv.config({ path: path.resolve(__dirname, '..', '..', '..', '.env'), override: true });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri:
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    'mongodb://127.0.0.1:27017/smart_property_platform',
  clientOrigin: process.env.CLIENT_ORIGIN || process.env.CLIENT_URL || 'http://localhost:5173',
  aiProvider: (process.env.AI_PROVIDER || 'demo').toLowerCase(),
  cloudflareAccountId: process.env.CLOUDFLARE_ACCOUNT_ID || '',
  cloudflareApiToken: process.env.CLOUDFLARE_API_TOKEN || '',
  cloudflareImageModel:
    process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-9b',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiImageModel: process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image',
  geminiTextModel: process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiImageModel: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1',
  stabilityApiKey: process.env.STABILITY_API_KEY || '',
  uploadsDir: path.resolve(__dirname, '..', '..', 'uploads'),
  demoAssetsDir: path.resolve(__dirname, '..', '..', 'public', 'demo'),
  maxUploadBytes: 10 * 1024 * 1024, // 10MB
};

export function isLiveAiConfigured() {
  if (
    env.aiProvider === 'cloudflare' &&
    env.cloudflareAccountId.trim().length > 0 &&
    env.cloudflareApiToken.trim().length > 0
  ) {
    return true;
  }
  if (env.aiProvider === 'gemini' && env.geminiApiKey.trim().length > 0) {
    return true;
  }
  if (env.aiProvider === 'openai' && env.openaiApiKey.trim().length > 0) {
    return true;
  }
  if (env.aiProvider === 'stability' && env.stabilityApiKey.trim().length > 0) {
    return true;
  }
  return false;
}
