import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { env } from '../config/env.js';

const mediaDir = path.join(env.uploadsDir, 'member3');
if (!fs.existsSync(mediaDir)) {
  fs.mkdirSync(mediaDir, { recursive: true });
}

const panoramaStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, mediaDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `pano-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
  },
});

export const uploadPanoramaImage = multer({
  storage: panoramaStorage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error('360° panorama must be JPG, JPEG, PNG, or WEBP.');
      err.statusCode = 400;
      cb(err, false);
    }
  },
});

const modelStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, mediaDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ext === '.gltf' ? '.gltf' : '.glb';
    cb(null, `model3d-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
  },
});

export const upload3dModel = multer({
  storage: modelStorage,
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.glb', '.gltf'].includes(ext)) {
      cb(null, true);
    } else {
      const err = new Error('Only .glb or .gltf 3D model files are supported.');
      err.statusCode = 400;
      cb(err, false);
    }
  },
});
