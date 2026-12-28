import express from 'express';
import {
  createEnquiry,
  getEnquiryById,
  getReceivedEnquiries,
  getSentEnquiries,
  submitPostVisitFeedback,
  updateEnquiryStatus,
} from '../controllers/enquiryController.js';

const router = express.Router();

router.post('/properties/:id/enquiries', createEnquiry);
router.get('/enquiries/sent', getSentEnquiries);
router.get('/enquiries/received', getReceivedEnquiries);
router.get('/enquiries/:id', getEnquiryById);
router.patch('/enquiries/:id/status', updateEnquiryStatus);
router.post('/enquiries/:id/feedback', submitPostVisitFeedback);

export default router;
