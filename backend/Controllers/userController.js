const User = require('../Models/User');
const Property = require('../Models/Property');
const Favourite = require('../Models/Favourite');
const Notification = require('../Models/Notification');
const { toPublicUploadUrl } = require('../Middleware/upload');

// GET /api/users/me
const getMe = async (req, res, next) => {
  try {
    const unreadNotifications = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });
    return res.json({
      user: req.user.toSafeJSON(),
      unreadNotifications,
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/users/me
const updateMe = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) {
      const trimmed = String(req.body.name).trim();
      if (!trimmed) return res.status(400).json({ message: 'Name cannot be empty.' });
      updates.name = trimmed;
    }
    if (req.body.phone !== undefined) {
      const trimmed = String(req.body.phone).trim();
      if (!trimmed) return res.status(400).json({ message: 'Phone number cannot be empty.' });
      updates.phone = trimmed;
    }
    if (req.body.bio !== undefined) {
      updates.bio = String(req.body.bio).trim().slice(0, 400);
    }
    if (req.body.role === 'seeker' || req.body.role === 'owner') {
      // Allow switching between seeker and owner, never self-elevate to admin
      if (req.user.role !== 'admin') {
        updates.role = req.body.role;
      }
    }
    if (req.file) {
      updates.avatarUrl = toPublicUploadUrl(req.file.filename);
    } else if (req.body.removeAvatar === 'true') {
      updates.avatarUrl = '';
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return res.json({
      message: 'Profile updated successfully.',
      user: updated.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/me/listings
const getMyListings = async (req, res, next) => {
  try {
    const listings = await Property.find({ ownerId: req.user._id }).sort({ createdAt: -1 });
    return res.json({ items: listings });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/me/favourites
const getMyFavourites = async (req, res, next) => {
  try {
    const favs = await Favourite.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate({
        path: 'propertyId',
        populate: { path: 'ownerId', select: 'name email phone role avatarUrl' },
      });

    // Exclude deleted properties cleanly
    const items = favs
      .map((f) => f.propertyId)
      .filter((p) => p && (p.status === 'approved' || p.status === 'sold' || p.status === 'rented'));

    return res.json({ items });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMe, updateMe, getMyListings, getMyFavourites };
