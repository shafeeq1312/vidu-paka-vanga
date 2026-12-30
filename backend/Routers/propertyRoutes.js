const express = require('express');
const { protect, optionalAuth, requireRole } = require('../Middleware/auth');
const { upload } = require('../Middleware/upload');
const {
  createProperty,
  getProperties,
  getPropertyById,
  getPropertyTourSpec,
  updateProperty,
  updatePropertyStatus,
  deleteProperty,
  toggleFavourite,
  reportProperty,
} = require('../Controllers/propertyController');

const router = express.Router();

const propertyUpload = upload.fields([
  { name: 'images', maxCount: 8 },
  { name: 'floorPlan', maxCount: 1 },
]);

router.get('/', optionalAuth, getProperties);
router.get('/:id/tour-spec', optionalAuth, getPropertyTourSpec);
router.get('/:id', optionalAuth, getPropertyById);

router.post('/', protect, requireRole('owner', 'admin'), propertyUpload, createProperty);
router.put('/:id', protect, propertyUpload, updateProperty);
router.patch('/:id/status', protect, updatePropertyStatus);
router.delete('/:id', protect, deleteProperty);

router.post('/:id/favourite', protect, toggleFavourite);
router.post('/:id/report', protect, reportProperty);

module.exports = router;
