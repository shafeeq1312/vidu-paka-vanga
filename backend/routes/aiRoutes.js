import express from 'express';
import {
  createInteriorPreview,
  deleteDesign,
  getDesigns,
} from '../controllers/aiController.js';
import { uploadRoomImage } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.post(
  '/interior-preview',
  uploadRoomImage.single('image'),
  createInteriorPreview
);
router.get('/designs', getDesigns);
router.delete('/designs/:id', deleteDesign);

export default router;
