import express from 'express';
import { createRequire } from 'module';
import {
  aiCompareProperties,
  aiRealEstateChat,
  translateBatchEndpoint,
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
  predictPropertyFutureValue,
  proxyPanoramaImage,
  reverseGeocodeEndpoint,
  searchAnyLocation,
  upload3dModelMedia,
  uploadPanoramaMedia,
} from '../Controllers/member3Controller.js';
import {
  upload3dModel,
  uploadPanoramaImage,
} from '../Middleware/mediaUploadMiddleware.js';

const require = createRequire(import.meta.url);
const { protect, requireRole } = require('../Middleware/auth.js');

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
router.post('/location/future-value', predictPropertyFutureValue);
router.post('/ai/chat', aiRealEstateChat);
router.post('/ai/compare', aiCompareProperties);
router.post('/translate', translateBatchEndpoint);
router.get('/member3/properties', listPropertiesWithDistance);

// Property Location, Nearby & Media APIs
router.get('/media/panorama-image', proxyPanoramaImage);
router.get('/properties/:id/location', getPropertyLocation);
router.get('/properties/:id/nearby', getPropertyNearbyPlaces);
router.get('/properties/:id/media', getPropertyMedia);
router.post(
  '/properties/:id/media/360',
  protect,
  requireRole('owner', 'admin'),
  uploadPanoramaImage.single('panorama'),
  uploadPanoramaMedia
);
router.post(
  '/properties/:id/media/3d',
  protect,
  requireRole('owner', 'admin'),
  upload3dModel.single('model'),
  upload3dModelMedia
);
router.delete(
  '/properties/:id/media/:mediaId',
  protect,
  requireRole('owner', 'admin'),
  deletePropertyMedia
);

export default router;
