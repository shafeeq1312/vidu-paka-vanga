import express from 'express';
import { createRequire } from 'module';
import {
  createInteriorPreview,
  deleteDesign,
  getDesigns,
  saveDesign,
} from '../controllers/aiController.js';
import { uploadRoomImage } from '../middleware/uploadMiddleware.js';

const require = createRequire(import.meta.url);
const { protect } = require('../Middleware/auth.js');

const router = express.Router();

router.use(protect);

router.post(
  '/interior-preview',
  uploadRoomImage.single('image'),
  createInteriorPreview
);
router.post('/designs', saveDesign);
router.get('/designs', getDesigns);
router.delete('/designs/:id', deleteDesign);

export default router;
