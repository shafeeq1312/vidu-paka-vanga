import express from 'express';
import { createRequire } from 'node:module';
import {
  analyzeLocationMarketCost,
  deletePropertyMedia,
  getAllDistricts,
  getMapProperties,
  getNearbyByCoordinates,
  getPropertiesByDistrict,
  getPropertyLocation,
  getPropertyMedia,
  getPropertyNearbyPlaces,
  ipLocateEndpoint,
  listPropertiesWithDistance,
  nearbySearchProperties,
  proxyPanoramaImage,
  reverseGeocodeEndpoint,
  searchAnyLocation,
  upload3dModelMedia,
  uploadPanoramaMedia,
} from '../controllers/member3Controller.js';
import {
  upload3dModel,
  uploadPanoramaImage,
} from '../middleware/mediaUploadMiddleware.js';

const require = createRequire(import.meta.url);
const { protect } = require('../../Middleware/auth.js');

const router = express.Router();

// District & Discovery APIs
router.get('/districts', getAllDistricts);
router.get('/districts/:districtId/properties', getPropertiesByDistrict);
router.get('/properties/map', getMapProperties);
router.get('/properties/nearby-search', nearbySearchProperties);

// Search & Distance Comparison
router.get('/location/search', searchAnyLocation);
router.get('/location/reverse', reverseGeocodeEndpoint);
router.get('/location/ip-locate', ipLocateEndpoint);
router.get('/location/nearby', getNearbyByCoordinates);
router.get('/location/market-analysis', analyzeLocationMarketCost);
router.get('/member3/properties', listPropertiesWithDistance);

// Property Location, Nearby & Media APIs
router.get('/media/panorama-image', proxyPanoramaImage);
router.get('/properties/:id/location', getPropertyLocation);
router.get('/properties/:id/nearby', getPropertyNearbyPlaces);
router.get('/properties/:id/media', getPropertyMedia);
router.post(
  '/properties/:id/media/360',
  protect,
  uploadPanoramaImage.single('panorama'),
  uploadPanoramaMedia
);
router.post(
  '/properties/:id/media/3d',
  protect,
  upload3dModel.single('model'),
  upload3dModelMedia
);
router.delete('/properties/:id/media/:mediaId', protect, deletePropertyMedia);

export default router;
