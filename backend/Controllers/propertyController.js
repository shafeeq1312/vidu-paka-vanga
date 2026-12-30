const Property = require('../Models/Property');
const Favourite = require('../Models/Favourite');
const Report = require('../Models/Report');
const Notification = require('../Models/Notification');
const { toPublicUploadUrl } = require('../Middleware/upload');

const escapeRegex = (val) => String(val).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const CITY_FALLBACK_COORDS = {
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  coimbatore: { lat: 11.0168, lng: 76.9558 },
  madurai: { lat: 9.9252, lng: 78.1198 },
  dindigul: { lat: 10.3673, lng: 77.9803 },
  tiruchirappalli: { lat: 10.7905, lng: 78.7047 },
  trichy: { lat: 10.7905, lng: 78.7047 },
  salem: { lat: 11.6643, lng: 78.146 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  pune: { lat: 18.5204, lng: 73.8567 },
  delhi: { lat: 28.6139, lng: 77.209 },
};

const resolveCoordinates = (lat, lng, city) => {
  const numLat = parseNumberOrNull(lat);
  const numLng = parseNumberOrNull(lng);
  if (numLat !== null && numLng !== null) {
    return { lat: numLat, lng: numLng };
  }
  const key = String(city || '').toLowerCase().trim();
  const matched = CITY_FALLBACK_COORDS[key];
  return matched ? { ...matched } : { lat: 13.0827, lng: 80.2707 };
};

const buildDefaultRooms = (bedrooms = 2, propertyType = 'house', heightFt = 10) => {
  const beds = Math.max(1, Math.min(6, Number(bedrooms) || 2));
  const rooms = [
    {
      name: 'Living Room',
      roomType: 'living_room',
      floorLevel: 0,
      lengthFt: 18,
      widthFt: 14,
      heightFt,
      entryAngleDeg: 0,
      connectedRooms: ['Kitchen', 'Master Bedroom', propertyType === 'villa' || propertyType === 'house' ? 'Garden Courtyard' : 'Balcony'],
      captureNotes: 'Auto-configured interactive 3D starter node.',
    },
    {
      name: 'Kitchen',
      roomType: 'kitchen',
      floorLevel: 0,
      lengthFt: 12,
      widthFt: 10,
      heightFt,
      entryAngleDeg: 90,
      connectedRooms: ['Living Room', 'Dining'],
      captureNotes: 'Open-plan modular kitchen layout.',
    },
    {
      name: 'Master Bedroom',
      roomType: 'bedroom',
      floorLevel: beds >= 3 ? 1 : 0,
      lengthFt: 15,
      widthFt: 12,
      heightFt,
      entryAngleDeg: 180,
      connectedRooms: ['Living Room', 'Balcony'],
      captureNotes: 'Primary bedroom suite view.',
    },
  ];
  if (beds >= 2) {
    rooms.push({
      name: 'Guest Bedroom',
      roomType: 'bedroom',
      floorLevel: beds >= 3 ? 1 : 0,
      lengthFt: 13,
      widthFt: 11,
      heightFt,
      entryAngleDeg: 270,
      connectedRooms: ['Living Room'],
      captureNotes: 'Secondary bedroom ready for 3D inspection.',
    });
  }
  rooms.push({
    name: propertyType === 'villa' || propertyType === 'house' ? 'Garden & Outdoor' : 'Balcony View',
    roomType: 'balcony',
    floorLevel: 0,
    lengthFt: 14,
    widthFt: 8,
    heightFt,
    entryAngleDeg: 45,
    connectedRooms: ['Living Room'],
    captureNotes: 'Exterior & daylight view.',
  });
  return rooms;
};

const parseJson = (value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const parseAmenities = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((a) => String(a).trim()).filter(Boolean);
  const parsed = parseJson(value, null);
  if (Array.isArray(parsed)) return parsed.map((a) => String(a).trim()).filter(Boolean);
  return String(value)
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);
};

const parseNumberOrNull = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
};

const parseExistingImages = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter(Boolean);
  const parsed = parseJson(val, null);
  if (Array.isArray(parsed)) return parsed.filter(Boolean);
  return [String(val)].filter(Boolean);
};

const parseVirtualTour = (rawValue, floorPlanUrlOverride, existingTour = {}) => {
  const raw = parseJson(rawValue, {}) || {};
  const existing = existingTour && typeof existingTour.toObject === 'function'
    ? existingTour.toObject()
    : existingTour || {};

  const rooms = Array.isArray(raw.rooms)
    ? raw.rooms
        .filter((r) => r && String(r.name || '').trim())
        .map((r) => ({
          name: String(r.name).trim(),
          roomType: r.roomType || 'living_room',
          floorLevel: parseNumberOrNull(r.floorLevel) ?? 0,
          lengthFt: parseNumberOrNull(r.lengthFt),
          widthFt: parseNumberOrNull(r.widthFt),
          heightFt: parseNumberOrNull(r.heightFt) ?? 10,
          entryAngleDeg: parseNumberOrNull(r.entryAngleDeg) ?? 0,
          connectedRooms: Array.isArray(r.connectedRooms)
            ? r.connectedRooms.map((c) => String(c).trim()).filter(Boolean)
            : typeof r.connectedRooms === 'string'
              ? r.connectedRooms.split(',').map((c) => c.trim()).filter(Boolean)
              : [],
          captureNotes: String(r.captureNotes || '').trim().slice(0, 300),
        }))
    : existing.rooms || [];

  return {
    // Preserve Member 3 virtual-tour media & metadata when Member 2 edits a listing
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : Boolean(existing.enabled),
    virtualTourTitle:
      raw.virtualTourTitle !== undefined
        ? String(raw.virtualTourTitle).trim().slice(0, 140)
        : existing.virtualTourTitle || '',
    virtualTourDescription:
      raw.virtualTourDescription !== undefined
        ? String(raw.virtualTourDescription).trim().slice(0, 1000)
        : existing.virtualTourDescription || '',
    panoramas: Array.isArray(raw.panoramas) ? raw.panoramas : existing.panoramas || [],
    models3d: Array.isArray(raw.models3d) ? raw.models3d : existing.models3d || [],
    // Existing Member 2 capture-spec fields
    captureMode: ['none', 'panorama_360', 'model_3d', 'both'].includes(raw.captureMode)
      ? raw.captureMode
      : existing.captureMode || 'none',
    captureReadiness: ['not_started', 'needs_capture', 'ready_for_conversion', 'published'].includes(
      raw.captureReadiness
    )
      ? raw.captureReadiness
      : existing.captureReadiness || 'not_started',
    floorCount: Math.max(1, parseNumberOrNull(raw.floorCount) ?? existing.floorCount ?? 1),
    ceilingHeightFt: parseNumberOrNull(raw.ceilingHeightFt) ?? existing.ceilingHeightFt ?? 10,
    compassHeadingDeg:
      raw.compassHeadingDeg !== undefined
        ? parseNumberOrNull(raw.compassHeadingDeg)
        : existing.compassHeadingDeg ?? null,
    captureDevice: raw.captureDevice !== undefined ? raw.captureDevice || '' : existing.captureDevice || '',
    lightingCondition:
      raw.lightingCondition !== undefined ? raw.lightingCondition || '' : existing.lightingCondition || '',
    imageFormat: raw.imageFormat !== undefined ? raw.imageFormat || '' : existing.imageFormat || '',
    focalLengthMm:
      raw.focalLengthMm !== undefined
        ? parseNumberOrNull(raw.focalLengthMm)
        : existing.focalLengthMm ?? null,
    overlapPercent: parseNumberOrNull(raw.overlapPercent) ?? existing.overlapPercent ?? 70,
    referenceScaleMeters:
      raw.referenceScaleMeters !== undefined
        ? parseNumberOrNull(raw.referenceScaleMeters)
        : existing.referenceScaleMeters ?? null,
    preferredOutputFormat:
      raw.preferredOutputFormat !== undefined
        ? raw.preferredOutputFormat || ''
        : existing.preferredOutputFormat || '',
    floorPlanUrl:
      floorPlanUrlOverride !== undefined
        ? floorPlanUrlOverride
        : raw.floorPlanUrl !== undefined
          ? raw.floorPlanUrl || ''
          : existing.floorPlanUrl || '',
    captureNotes:
      raw.captureNotes !== undefined
        ? String(raw.captureNotes || '').trim().slice(0, 1000)
        : existing.captureNotes || '',
    rooms,
  };
};

// POST /api/properties
const createProperty = async (req, res, next) => {
  try {
    const {
      title,
      description,
      listingType,
      propertyType,
      price,
      bedrooms,
      bathrooms,
      builtUpArea,
      areaUnit,
      furnishing,
      amenities,
      address,
      city,
      area,
      lat,
      lng,
      status,
      virtualTour,
    } = req.body;

    // Any authenticated active user (seeker, owner, or admin) can upload a house for rent or sale.
    const imageFiles = req.files?.images || [];
    const floorPlanFiles = req.files?.floorPlan || [];
    const uploadedImages = imageFiles.map((f) => toPublicUploadUrl(f.filename));
    const floorPlanUrl = floorPlanFiles[0] ? toPublicUploadUrl(floorPlanFiles[0].filename) : undefined;
    const safeStatus = status === 'draft' ? 'draft' : 'pending';

    const coords = resolveCoordinates(lat, lng, city);
    const parsedTour = parseVirtualTour(virtualTour, floorPlanUrl);
    const guaranteedTour = {
      ...parsedTour,
      enabled: true,
      captureMode: parsedTour.captureMode && parsedTour.captureMode !== 'none' ? parsedTour.captureMode : 'both',
      captureReadiness:
        parsedTour.captureReadiness && parsedTour.captureReadiness !== 'not_started'
          ? parsedTour.captureReadiness
          : 'ready_for_conversion',
      rooms:
        Array.isArray(parsedTour.rooms) && parsedTour.rooms.length > 0
          ? parsedTour.rooms
          : buildDefaultRooms(bedrooms, propertyType, parsedTour.ceilingHeightFt || 10),
    };

    const property = await Property.create({
      ownerId: req.user._id,
      title,
      description,
      listingType,
      propertyType,
      price: Number(price),
      bedrooms: Number(bedrooms),
      bathrooms: Number(bathrooms),
      builtUpArea: Number(builtUpArea),
      areaUnit: areaUnit === 'sqm' ? 'sqm' : 'sqft',
      furnishing: ['furnished', 'semi-furnished', 'unfurnished'].includes(furnishing)
        ? furnishing
        : 'unfurnished',
      amenities: parseAmenities(amenities),
      address,
      city,
      area,
      location: coords,
      geoLocation: {
        type: 'Point',
        coordinates: [coords.lng, coords.lat],
      },
      images: uploadedImages,
      virtualTour: guaranteedTour,
      status: safeStatus,
    });

    if (safeStatus === 'pending') {
      await Notification.create({
        userId: req.user._id,
        title: 'Listing submitted for review',
        message: `"${property.title}" has been submitted and is awaiting administrator approval.`,
        type: 'info',
        relatedPropertyId: property._id,
      });
    }

    return res.status(201).json({
      message: safeStatus === 'draft' ? 'Property saved as draft.' : 'Property submitted for admin review.',
      property,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/properties
const getProperties = async (req, res, next) => {
  try {
    const {
      q,
      city,
      area,
      listingType,
      propertyType,
      minPrice,
      maxPrice,
      bedrooms,
      bathrooms,
      furnishing,
      amenities,
      captureMode,
      sort = 'newest',
      page = 1,
      limit = 9,
    } = req.query;

    const filter = { status: 'approved' };

    if (listingType && ['rent', 'sale'].includes(listingType)) {
      filter.listingType = listingType;
    }
    if (propertyType && ['house', 'apartment', 'villa', 'studio', 'townhouse', 'other'].includes(propertyType)) {
      filter.propertyType = propertyType;
    }
    if (captureMode && ['panorama_360', 'model_3d', 'both', 'any_tour'].includes(captureMode)) {
      filter['virtualTour.captureMode'] =
        captureMode === 'any_tour'
          ? { $in: ['panorama_360', 'model_3d', 'both'] }
          : captureMode;
    }
    if (city && String(city).trim()) {
      filter.city = new RegExp(escapeRegex(city), 'i');
    }
    if (area && String(area).trim()) {
      filter.area = new RegExp(escapeRegex(area), 'i');
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { city: regex },
        { area: regex },
        { address: regex },
      ];
    }

    const minP = parseNumberOrNull(minPrice);
    const maxP = parseNumberOrNull(maxPrice);
    if (minP !== null || maxP !== null) {
      filter.price = {};
      if (minP !== null) filter.price.$gte = minP;
      if (maxP !== null) filter.price.$lte = maxP;
    }

    const minBeds = parseNumberOrNull(bedrooms);
    if (minBeds !== null && minBeds > 0) filter.bedrooms = { $gte: minBeds };

    const minBaths = parseNumberOrNull(bathrooms);
    if (minBaths !== null && minBaths > 0) filter.bathrooms = { $gte: minBaths };

    if (furnishing && ['furnished', 'semi-furnished', 'unfurnished'].includes(furnishing)) {
      filter.furnishing = furnishing;
    }

    if (amenities && String(amenities).trim()) {
      const requested = String(amenities)
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);
      if (requested.length > 0) {
        filter.amenities = { $all: requested.map((a) => new RegExp(`^${escapeRegex(a)}$`, 'i')) };
      }
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1, createdAt: -1 };
    else if (sort === 'price_desc') sortObj = { price: -1, createdAt: -1 };
    else if (sort === 'area_desc') sortObj = { builtUpArea: -1, createdAt: -1 };

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(48, Math.max(1, parseInt(limit, 10) || 9));
    const skip = (safePage - 1) * safeLimit;

    const [items, total] = await Promise.all([
      Property.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(safeLimit)
        .populate('ownerId', 'name email phone role avatarUrl'),
      Property.countDocuments(filter),
    ]);

    let favouriteSet = new Set();
    if (req.user && items.length > 0) {
      const favs = await Favourite.find({
        userId: req.user._id,
        propertyId: { $in: items.map((i) => i._id) },
      }).select('propertyId');
      favouriteSet = new Set(favs.map((f) => String(f.propertyId)));
    }

    const enriched = items.map((item) => ({
      ...item.toObject(),
      isFavourite: favouriteSet.has(String(item._id)),
    }));

    return res.json({
      items: enriched,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/properties/:id
const getPropertyById = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id).populate(
      'ownerId',
      'name email phone role avatarUrl bio'
    );

    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const isOwner = req.user && String(property.ownerId._id) === String(req.user._id);
    const isAdmin = req.user && req.user.role === 'admin';
    const isPublicStatus = ['approved', 'sold', 'rented'].includes(property.status);

    if (!isPublicStatus && !isOwner && !isAdmin) {
      return res.status(403).json({ message: 'This listing is not currently public.' });
    }

    let isFavourite = false;
    if (req.user) {
      const fav = await Favourite.findOne({ userId: req.user._id, propertyId: property._id });
      isFavourite = Boolean(fav);
    }

    return res.json({
      property: {
        ...property.toObject(),
        isFavourite,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/properties/:id/tour-spec
// Clean contract endpoint for a separate 3D / 360-degree conversion & viewing module
const getPropertyTourSpec = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id).select(
      'title city area address builtUpArea areaUnit bedrooms bathrooms location geoLocation images panoramaUrls model3dUrl virtualTour status'
    );
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }
    const vt = property.virtualTour || {};
    const panoramas = Array.isArray(vt.panoramas) ? vt.panoramas : [];
    const models3d = Array.isArray(vt.models3d) ? vt.models3d : [];

    return res.json({
      propertyId: property._id,
      title: property.title,
      address: `${property.address}, ${property.area}, ${property.city}`,
      builtUpArea: property.builtUpArea,
      areaUnit: property.areaUnit,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      location: property.location,
      sourcePhotos: property.images,
      panoramaNodes: property.panoramaUrls,
      model3dUrl: property.model3dUrl,
      // Derived availability flags (not duplicated in MongoDB)
      hasPanoramaView: panoramas.length > 0 || (property.panoramaUrls?.length || 0) > 0,
      has3dModel: models3d.length > 0 || Boolean(property.model3dUrl),
      virtualTour: vt,
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/properties/:id
const updateProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const isOwner = String(property.ownerId) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You can only edit your own listings.' });
    }

    const textFields = ['title', 'description', 'listingType', 'propertyType', 'address', 'city', 'area', 'areaUnit', 'furnishing'];
    for (const field of textFields) {
      if (req.body[field] !== undefined) property[field] = req.body[field];
    }

    if (req.body.price !== undefined) property.price = Number(req.body.price);
    if (req.body.bedrooms !== undefined) property.bedrooms = Number(req.body.bedrooms);
    if (req.body.bathrooms !== undefined) property.bathrooms = Number(req.body.bathrooms);
    if (req.body.builtUpArea !== undefined) property.builtUpArea = Number(req.body.builtUpArea);
    if (req.body.amenities !== undefined) property.amenities = parseAmenities(req.body.amenities);

    if (req.body.lat !== undefined || req.body.lng !== undefined) {
      const nextCoords = resolveCoordinates(
        req.body.lat !== undefined ? req.body.lat : property.location?.lat,
        req.body.lng !== undefined ? req.body.lng : property.location?.lng,
        property.city
      );
      property.location = nextCoords;
      property.geoLocation = {
        type: 'Point',
        coordinates: [nextCoords.lng, nextCoords.lat],
      };
    }

    const imageFiles = req.files?.images || [];
    const floorPlanFiles = req.files?.floorPlan || [];

    const keptImages =
      req.body.existingImages !== undefined ? parseExistingImages(req.body.existingImages) : property.images;
    const newImages = imageFiles.map((f) => toPublicUploadUrl(f.filename));
    property.images = [...keptImages, ...newImages].slice(0, 8);

    if (req.body.virtualTour !== undefined || floorPlanFiles.length > 0) {
      const floorPlanUrl = floorPlanFiles[0]
        ? toPublicUploadUrl(floorPlanFiles[0].filename)
        : undefined;
      const incoming = parseVirtualTour(
        req.body.virtualTour ?? {},
        floorPlanUrl,
        property.virtualTour
      );
      property.virtualTour = incoming;
    }

    if (req.body.status === 'draft' || req.body.status === 'pending') {
      property.status = req.body.status;
    }

    await property.save();

    return res.json({
      message: 'Property updated successfully.',
      property,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/properties/:id/status
const updatePropertyStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedOwnerStatuses = ['draft', 'pending', 'sold', 'rented', 'unavailable'];
    if (!allowedOwnerStatuses.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${allowedOwnerStatuses.join(', ')}.` });
    }

    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const isOwner = String(property.ownerId) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You can only update your own listings.' });
    }

    property.status = status;
    await property.save();

    return res.json({
      message: `Listing marked as ${status}.`,
      property,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/properties/:id
const deleteProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const isOwner = String(property.ownerId) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You can only delete your own listings.' });
    }

    await Promise.all([
      property.deleteOne(),
      Favourite.deleteMany({ propertyId: property._id }),
      Report.deleteMany({ propertyId: property._id }),
    ]);

    return res.json({ message: 'Property deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// POST /api/properties/:id/favourite
const toggleFavourite = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const existing = await Favourite.findOne({
      userId: req.user._id,
      propertyId: property._id,
    });

    if (existing) {
      await existing.deleteOne();
      return res.json({ saved: false, message: 'Removed from saved properties.' });
    }

    await Favourite.create({ userId: req.user._id, propertyId: property._id });
    return res.json({ saved: true, message: 'Saved to your favourites.' });
  } catch (err) {
    next(err);
  }
};

// POST /api/properties/:id/report
const reportProperty = async (req, res, next) => {
  try {
    const { reason, details = '' } = req.body;
    const allowedReasons = ['fake_listing', 'misleading_info', 'duplicate', 'scam_or_spam', 'unavailable', 'other'];
    if (!allowedReasons.includes(reason)) {
      return res.status(400).json({ message: 'Please select a valid report reason.' });
    }

    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const duplicate = await Report.findOne({
      propertyId: property._id,
      reporterId: req.user._id,
      status: 'open',
    });
    if (duplicate) {
      return res.status(409).json({ message: 'You have already submitted an open report for this property.' });
    }

    const report = await Report.create({
      propertyId: property._id,
      reporterId: req.user._id,
      reason,
      details: String(details).trim().slice(0, 1000),
    });

    return res.status(201).json({
      message: 'Report submitted. An administrator will review it shortly.',
      report,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createProperty,
  getProperties,
  getPropertyById,
  getPropertyTourSpec,
  updateProperty,
  updatePropertyStatus,
  deleteProperty,
  toggleFavourite,
  reportProperty,
};
