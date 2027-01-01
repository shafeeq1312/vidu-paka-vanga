import express from 'express';
import { createRequire } from 'module';
import {
  createEnquiry,
  getEnquiryById,
  getReceivedEnquiries,
  getSentEnquiries,
  submitPostVisitFeedback,
  updateEnquiryStatus,
} from '../Controllers/enquiryController.js';

const require = createRequire(import.meta.url);
const { protect } = require('../Middleware/auth.js');

const router = express.Router();

router.post('/properties/:id/enquiries', protect, createEnquiry);
router.get('/enquiries/sent', protect, getSentEnquiries);
router.get('/enquiries/received', protect, getReceivedEnquiries);
router.get('/enquiries/:id', protect, getEnquiryById);
router.patch('/enquiries/:id/status', protect, updateEnquiryStatus);
router.post('/enquiries/:id/feedback', protect, submitPostVisitFeedback);

export default router;
