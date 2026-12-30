const User = require('../Models/User');
const Property = require('../Models/Property');
const Report = require('../Models/Report');
const Favourite = require('../Models/Favourite');
const Notification = require('../Models/Notification');

const escapeRegex = (val) => String(val).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/admin/stats
const getStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      suspendedUsers,
      totalListings,
      pendingListings,
      approvedListings,
      openReports,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ status: 'suspended' }),
      Property.countDocuments(),
      Property.countDocuments({ status: 'pending' }),
      Property.countDocuments({ status: 'approved' }),
      Report.countDocuments({ status: 'open' }),
    ]);

    return res.json({
      totalUsers,
      suspendedUsers,
      totalListings,
      pendingListings,
      approvedListings,
      openReports,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/users
const getUsers = async (req, res, next) => {
  try {
    const { q, role, status } = req.query;
    const filter = {};
    if (role && ['seeker', 'owner', 'admin'].includes(role)) filter.role = role;
    if (status && ['active', 'suspended'].includes(status)) filter.status = status;
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    return res.json({ items: users.map((u) => u.toSafeJSON()) });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/users/:id/status
const updateUserStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ message: 'Status must be "active" or "suspended".' });
    }
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot suspend your own admin account.' });
    }

    const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!user) return res.status(404).json({ message: 'User not found.' });

    await Notification.create({
      userId: user._id,
      title: status === 'suspended' ? 'Account suspended' : 'Account reactivated',
      message:
        status === 'suspended'
          ? 'Your account has been suspended by an administrator.'
          : 'Your account has been reactivated. You can now use all features.',
      type: status === 'suspended' ? 'error' : 'success',
    });

    return res.json({
      message: `User marked as ${status}.`,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/listings
const getListings = async (req, res, next) => {
  try {
    const { status, q } = req.query;
    const filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    }
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: regex }, { city: regex }, { area: regex }, { address: regex }];
    }

    const listings = await Property.find(filter)
      .sort({ createdAt: -1 })
      .populate('ownerId', 'name email phone role status');

    return res.json({ items: listings });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/listings/:id/status
const updateListingStatus = async (req, res, next) => {
  try {
    const { status, moderationNote = '' } = req.body;
    const allowed = ['approved', 'rejected', 'hidden', 'pending'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${allowed.join(', ')}.` });
    }

    const property = await Property.findByIdAndUpdate(
      req.params.id,
      { status, moderationNote: String(moderationNote).trim().slice(0, 500) },
      { new: true }
    ).populate('ownerId', 'name email phone');

    if (!property) return res.status(404).json({ message: 'Listing not found.' });

    const typeMap = {
      approved: 'success',
      rejected: 'error',
      hidden: 'warning',
      pending: 'info',
    };
    const titleMap = {
      approved: 'Listing approved',
      rejected: 'Listing rejected',
      hidden: 'Listing hidden by moderator',
      pending: 'Listing moved to pending review',
    };
    const noteSuffix = moderationNote ? ` Note: ${moderationNote}` : '';

    await Notification.create({
      userId: property.ownerId._id,
      title: titleMap[status],
      message: `Your property "${property.title}" status is now ${status}.${noteSuffix}`,
      type: typeMap[status],
      relatedPropertyId: property._id,
    });

    return res.json({
      message: `Listing updated to ${status}.`,
      property,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/listings/:id
const deleteListing = async (req, res, next) => {
  try {
    const property = await Property.findByIdAndDelete(req.params.id);
    if (!property) return res.status(404).json({ message: 'Listing not found.' });

    await Promise.all([
      Favourite.deleteMany({ propertyId: property._id }),
      Report.deleteMany({ propertyId: property._id }),
      Notification.create({
        userId: property.ownerId,
        title: 'Listing removed',
        message: `Your listing "${property.title}" was removed by an administrator.`,
        type: 'error',
      }),
    ]);

    return res.json({ message: 'Listing removed successfully.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/reports
const getReports = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && ['open', 'resolved', 'dismissed'].includes(status)) {
      filter.status = status;
    }

    const reports = await Report.find(filter)
      .sort({ createdAt: -1 })
      .populate('propertyId', 'title city area status price listingType images ownerId')
      .populate('reporterId', 'name email phone')
      .populate('resolvedBy', 'name email');

    return res.json({ items: reports });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/reports/:id
const updateReport = async (req, res, next) => {
  try {
    const { status, adminNote = '', listingAction } = req.body;
    if (!['resolved', 'dismissed', 'open'].includes(status)) {
      return res.status(400).json({ message: 'Invalid report status.' });
    }

    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found.' });

    report.status = status;
    report.adminNote = String(adminNote).trim().slice(0, 500);
    report.resolvedBy = req.user._id;
    await report.save();

    if (listingAction && ['hidden', 'rejected'].includes(listingAction)) {
      const property = await Property.findByIdAndUpdate(
        report.propertyId,
        { status: listingAction, moderationNote: report.adminNote || 'Flagged by community report.' },
        { new: true }
      );
      if (property) {
        await Notification.create({
          userId: property.ownerId,
          title: `Listing ${listingAction} following report`,
          message: `Your listing "${property.title}" was marked as ${listingAction}.${report.adminNote ? ` Note: ${report.adminNote}` : ''}`,
          type: 'warning',
          relatedPropertyId: property._id,
        });
      }
    }

    const populated = await Report.findById(report._id)
      .populate('propertyId', 'title city area status price listingType images')
      .populate('reporterId', 'name email')
      .populate('resolvedBy', 'name email');

    return res.json({
      message: `Report marked as ${status}.`,
      report: populated,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getStats,
  getUsers,
  updateUserStatus,
  getListings,
  updateListingStatus,
  deleteListing,
  getReports,
  updateReport,
};
