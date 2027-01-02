import User from '../Models/User.js';
import Property from '../Models/Property.js';
import Favourite from '../Models/Favourite.js';
import Notification from '../Models/M1Notification.js';
import { toPublicUploadUrl } from '../Middleware/upload.js';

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
    if (req.body.alternatePhone !== undefined) {
      updates.alternatePhone = String(req.body.alternatePhone).trim().slice(0, 25);
    }
    if (req.body.city !== undefined) {
      updates.city = String(req.body.city).trim().slice(0, 80);
    }
    if (req.body.address !== undefined) {
      updates.address = String(req.body.address).trim().slice(0, 240);
    }
    if (req.body.occupation !== undefined) {
      updates.occupation = String(req.body.occupation).trim().slice(0, 100);
    }
    if (req.body.dateOfBirth !== undefined) {
      updates.dateOfBirth = String(req.body.dateOfBirth).trim().slice(0, 20);
    }
    if (req.body.preferredLanguage !== undefined) {
      updates.preferredLanguage = String(req.body.preferredLanguage).trim().slice(0, 40) || 'English';
    }
    if (req.body.preferredBudget !== undefined) {
      updates.preferredBudget = String(req.body.preferredBudget).trim().slice(0, 80);
    }
    // Account role is locked after registration and cannot be changed via profile update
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

export { getMe, updateMe, getMyListings, getMyFavourites };
