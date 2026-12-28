const express = require('express');
const { protect, requireRole } = require('../Middleware/auth');
const {
  getStats,
  getUsers,
  updateUserStatus,
  getListings,
  updateListingStatus,
  deleteListing,
  getReports,
  updateReport,
} = require('../Controllers/adminController');

const router = express.Router();

router.use(protect, requireRole('admin'));

router.get('/stats', getStats);
router.get('/users', getUsers);
router.patch('/users/:id/status', updateUserStatus);

router.get('/listings', getListings);
router.patch('/listings/:id/status', updateListingStatus);
router.delete('/listings/:id', deleteListing);

router.get('/reports', getReports);
router.patch('/reports/:id', updateReport);

module.exports = router;
