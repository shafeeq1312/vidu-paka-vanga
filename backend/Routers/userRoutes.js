const express = require('express');
const { protect } = require('../Middleware/auth');
const { upload } = require('../Middleware/upload');
const {
  getMe,
  updateMe,
  getMyListings,
  getMyFavourites,
} = require('../Controllers/userController');

const router = express.Router();

router.use(protect);
router.get('/me', getMe);
router.put('/me', upload.single('avatar'), updateMe);
router.get('/me/listings', getMyListings);
router.get('/me/favourites', getMyFavourites);

module.exports = router;
