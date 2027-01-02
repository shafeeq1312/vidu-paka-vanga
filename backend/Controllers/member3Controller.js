import fs from 'fs';
import path from 'path';
import PropertyMedia from '../Models/PropertyMedia.js';
import M2Property from '../Models/Property.js';
import { env } from '../Config/env.js';
import {
  NEARBY_CATEGORIES,
  findNearbyPlaces,
  haversineKm,
  reverseGeocodeCoords,
  searchLocations,
} from '../services/member3LocationService.js';
import {
  TAMIL_NADU_DISTRICTS,
  TAMIL_NADU_PROPERTIES,
} from '../services/tamilNaduData.js';

async function ensureTamilNaduSeeded() {
  const count = await PropertyMedia.estimatedDocumentCount();
  if (count >= TAMIL_NADU_PROPERTIES.length) return;
  const ops = TAMIL_NADU_PROPERTIES.map((p) => ({
    updateOne: {
      filter: { propertyId: p.id },
      update: {
        $setOnInsert: {
          propertyId: p.id,
          name: p.name,
          district: p.district,
          area: p.area,
          locationLabel: p.location,
          listingType: p.listingType,
          type: p.type,
          priceLabel: p.priceLabel,
          priceInLakhs: p.priceInLakhs || 0,
          rentMonthly: p.rentMonthly || 0,
          bedrooms: p.bedrooms,
          bathrooms: p.bathrooms,
          areaSqft: p.areaSqft,
          areaSqftNum: p.areaSqftNum || 1500,
          furnishing: p.furnishing,
          facing: p.facing,
          parking: p.parking,
          architectureStyle: p.architectureStyle || 'courtyard-villa',
          themeColor: p.themeColor || '#9c7a54',
          highlights: p.highlights,
          description: p.description,
          photos: p.photos,
          latitude: p.latitude,
          longitude: p.longitude,
          geoLocation: {
            type: 'Point',
            coordinates: [p.longitude, p.latitude], // GeoJSON [lng, lat]
          },
          panoramas: p.panoramas || [],
          models3d: [],
        },
      },
      upsert: true,
    },
  }));
  await PropertyMedia.bulkWrite(ops);
}

// Keep approved Owner-uploaded houses (Member 2) synced into Explore / Maps (Member 3)
async function syncApprovedM2Properties() {
  try {
    const approvedDocs = await M2Property.find({ status: 'approved' }).lean();
    const activeIds = new Set();

    const ops = approvedDocs.map((p) => {
      const pid = String(p._id);
      activeIds.add(pid);
      const isRent = p.listingType === 'rent';
      const city = String(p.city || 'Dindigul').trim();
      const area = String(p.area || city).trim();
      const districtMatch = TAMIL_NADU_DISTRICTS.find(
        (d) => d.name.toLowerCase() === city.toLowerCase()
      );
      const lat = Number(p.location?.lat) || districtMatch?.latitude || 10.3673;
      const lng = Number(p.location?.lng) || districtMatch?.longitude || 77.9803;
      const photos = Array.isArray(p.images) && p.images.length > 0
        ? p.images
        : ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80'];
      const priceLabel = isRent
        ? `₹${Number(p.price || 0).toLocaleString('en-IN')} / mo`
        : Number(p.price) >= 10000000
          ? `₹${(Number(p.price) / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`
          : `₹${(Number(p.price || 0) / 100000).toFixed(0)} Lakhs`;

      return {
        updateOne: {
          filter: { propertyId: pid },
          update: {
            $set: {
              propertyId: pid,
              name: p.title || 'Listed Home',
              district: city,
              area,
              locationLabel: `${area}, ${city}`,
              listingType: p.listingType === 'rent' ? 'rent' : 'sale',
              type: p.propertyType || 'house',
              priceLabel,
              priceInLakhs: isRent ? 0 : Math.round((Number(p.price || 0) / 100000) * 100) / 100,
              rentMonthly: isRent ? Number(p.price || 0) : 0,
              bedrooms: Number(p.bedrooms || 2),
              bathrooms: Number(p.bathrooms || 2),
              areaSqft: `${Number(p.builtUpArea || 1200)} ${p.areaUnit || 'sqft'}`,
              areaSqftNum: Number(p.builtUpArea || 1200),
              furnishing: p.furnishing || 'semi-furnished',
              facing: 'East Facing',
              parking: (p.amenities || []).includes('Parking') ? 'Covered Parking' : 'Street / Open',
              architectureStyle:
                p.propertyType === 'apartment'
                  ? 'modern-apartment'
                  : p.propertyType === 'townhouse'
                  ? 'duplex-garden'
                  : 'courtyard-villa',
              themeColor: '#1d5b8c',
              highlights: Array.isArray(p.amenities) ? p.amenities : [],
              description: p.description || '',
              photos,
              latitude: lat,
              longitude: lng,
              geoLocation: {
                type: 'Point',
                coordinates: [lng, lat],
              },
              panoramas: photos.slice(0, 3).map((url, idx) => ({
                roomName: idx === 0 ? 'Living Room' : idx === 1 ? 'Bedroom' : 'Kitchen & Dining',
                imageUrl: url,
              })),
            },
          },
          upsert: true,
        },
      };
    });

    if (ops.length > 0) {
      await PropertyMedia.bulkWrite(ops);
    }

    // Remove previously synced uploaded properties that are no longer approved
    const syncedRows = await PropertyMedia.find(
      { propertyId: { $not: /^tn-/ } },
      { propertyId: 1 }
    ).lean();
    const staleIds = syncedRows
      .map((r) => r.propertyId)
      .filter((pid) => !activeIds.has(pid));
    if (staleIds.length > 0) {
      await PropertyMedia.deleteMany({ propertyId: { $in: staleIds } });
    }
  } catch (err) {
    console.warn('[Member3] Could not sync approved Member 2 listings:', err.message);
  }
}

function serializeProperty(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const panoramas = obj.panoramas || [];
  const models3d = obj.models3d || [];
  return {
    id: obj.propertyId || obj.id,
    name: obj.name,
    district: obj.district,
    area: obj.area,
    location: obj.locationLabel || obj.location,
    listingType: obj.listingType,
    type: obj.type,
    priceLabel: obj.priceLabel,
    priceInLakhs: obj.priceInLakhs || 0,
    rentMonthly: obj.rentMonthly || 0,
    bedrooms: obj.bedrooms,
    bathrooms: obj.bathrooms,
    areaSqft: obj.areaSqft,
    areaSqftNum: obj.areaSqftNum || 1500,
    furnishing: obj.furnishing,
    facing: obj.facing,
    parking: obj.parking,
    architectureStyle: obj.architectureStyle || 'courtyard-villa',
    themeColor: obj.themeColor || '#9c7a54',
    highlights: obj.highlights || [],
    description: obj.description,
    photos: obj.photos || [],
    latitude: obj.latitude,
    longitude: obj.longitude,
    geoLocation: obj.geoLocation || {
      type: 'Point',
      coordinates: [obj.longitude, obj.latitude],
    },
    panoramas,
    models3d,
    has360View: panoramas.length > 0,
    has3dModel: models3d.length > 0,
    has3dPreview: true,
  };
}

export async function getAllDistricts(_req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    return res.status(200).json({
      success: true,
      count: TAMIL_NADU_DISTRICTS.length,
      data: TAMIL_NADU_DISTRICTS.map((d) => ({
        id: d.name.toLowerCase().replace(/\s+/g, '-'),
        name: d.name,
        latitude: d.lat,
        longitude: d.lng,
        areas: d.areas,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function getPropertiesByDistrict(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    const districtParam = String(req.params.districtId || '').toLowerCase();
    const match = TAMIL_NADU_DISTRICTS.find(
      (d) =>
        d.name.toLowerCase() === districtParam ||
        d.name.toLowerCase().replace(/\s+/g, '-') === districtParam
    );

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'District not found.',
      });
    }

    const filter = { district: match.name };
    if (req.query.listingType === 'rent' || req.query.listingType === 'sale') {
      filter.listingType = req.query.listingType;
    }
    if (req.query.area) {
      filter.area = new RegExp(String(req.query.area), 'i');
    }

    const docs = await PropertyMedia.find(filter);
    return res.status(200).json({
      success: true,
      district: match.name,
      count: docs.length,
      data: docs.map(serializeProperty),
    });
  } catch (error) {
    next(error);
  }
}

export async function getMapProperties(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    await syncApprovedM2Properties();
    const filter = {};
    if (req.query.district && req.query.district !== 'All') {
      filter.district = new RegExp(`^${String(req.query.district)}$`, 'i');
    }
    if (req.query.listingType === 'rent' || req.query.listingType === 'sale') {
      filter.listingType = req.query.listingType;
    }

    const docs = await PropertyMedia.find(filter).limit(60);
    return res.status(200).json({
      success: true,
      count: docs.length,
      data: docs.map((d) => ({
        id: d.propertyId,
        name: d.name,
        district: d.district,
        area: d.area,
        listingType: d.listingType,
        priceLabel: d.priceLabel,
        latitude: d.latitude,
        longitude: d.longitude,
        geoLocation: d.geoLocation,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function nearbySearchProperties(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const maxKm = Math.max(1, Number(req.query.maxDistanceKm) || 5);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({
        success: false,
        message: 'Valid lat and lng query parameters are required.',
      });
    }

    // MongoDB 2dsphere geo query — strictly within maxKm radius
    const docs = await PropertyMedia.find({
      geoLocation: {
        $nearSphere: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: maxKm * 1000,
        },
      },
    }).limit(40);

    const data = docs
      .map((d) => ({
        ...serializeProperty(d),
        distanceFromSearchKm: Number(
          haversineKm(lat, lng, d.latitude, d.longitude).toFixed(2)
        ),
      }))
      .filter((p) => Number.isFinite(p.distanceFromSearchKm) && p.distanceFromSearchKm <= maxKm)
      .sort((a, b) => a.distanceFromSearchKm - b.distanceFromSearchKm);

    return res.status(200).json({
      success: true,
      radiusKm: maxKm,
      count: data.length,
      data,
    });
  } catch (error) {
    next(error);
  }
}

export async function searchAnyLocation(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    await syncApprovedM2Properties();
    const q = String(req.query.q || '').trim();
    const listingType = String(req.query.listingType || 'all').toLowerCase();

    if (q.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please enter at least 2 characters to search a location.',
      });
    }

    const { places } = await searchLocations(q, listingType);
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const mongoFilter = {
      $or: [
        { district: regex },
        { area: regex },
        { name: regex },
        { locationLabel: regex },
      ],
    };
    if (listingType === 'rent' || listingType === 'sale') {
      mongoFilter.listingType = listingType;
    }

    let docs = await PropertyMedia.find(mongoFilter).limit(12);
    if (docs.length === 0 && places.length > 0) {
      const target = places[0];
      const geoFilter = {
        geoLocation: {
          $nearSphere: {
            $geometry: {
              type: 'Point',
              coordinates: [target.longitude, target.latitude],
            },
            $maxDistance: 50000,
          },
        },
      };
      if (listingType === 'rent' || listingType === 'sale') {
        geoFilter.listingType = listingType;
      }
      docs = await PropertyMedia.find(geoFilter).limit(9);
    }

    return res.status(200).json({
      success: true,
      places,
      properties: docs.map(serializeProperty),
    });
  } catch (error) {
    next(error);
  }
}

export async function getNearbyByCoordinates(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const category = String(req.query.category || 'bus_stop');
    const radiusKm = Number(req.query.radiusKm) || 5;
    const label = String(req.query.label || 'Tamil Nadu').trim();

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({
        success: false,
        message: 'Valid latitude (lat) and longitude (lng) are required.',
      });
    }

    const nearby = await findNearbyPlaces(
      { latitude: lat, longitude: lng, location: label },
      category,
      { radiusMeters: Math.min(15000, Math.max(1000, radiusKm * 1000)) }
    );
    const filteredPlaces = (nearby.places || [])
      .filter((p) => Number.isFinite(Number(p.distanceKm)) && Number(p.distanceKm) <= radiusKm)
      .sort((a, b) => Number(a.distanceKm) - Number(b.distanceKm));

    return res.status(200).json({
      success: true,
      ...nearby,
      radiusKm,
      places: filteredPlaces,
    });
  } catch (error) {
    next(error);
  }
}

export async function listPropertiesWithDistance(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    await syncApprovedM2Properties();
    const district = req.query.district ? String(req.query.district).trim() : 'Dindigul';
    const listingType = String(req.query.listingType || 'all').toLowerCase();
    const category = String(req.query.category || 'railway_station');
    const maxDistanceKm = req.query.maxDistanceKm
      ? Number(req.query.maxDistanceKm)
      : null;

    const filter = {};
    if (district && district.toLowerCase() !== 'all') {
      filter.district = new RegExp(`^${district}$`, 'i');
    }
    const area = req.query.area ? String(req.query.area).trim() : '';
    if (area && area.toLowerCase() !== 'all') {
      const escArea = area.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.area = new RegExp(`^${escArea}$`, 'i');
    }
    if (listingType === 'rent' || listingType === 'sale') {
      filter.listingType = listingType;
    }

    // BHK filter
    const bhk = req.query.bhk ? Number(req.query.bhk) : 0;
    if (bhk >= 4) {
      filter.bedrooms = { $gte: 4 };
    } else if (bhk > 0) {
      filter.bedrooms = bhk;
    }

    // Area sq.ft filter
    const areaRange = String(req.query.areaRange || '');
    if (areaRange === 'under1200') {
      filter.areaSqftNum = { $lt: 1200 };
    } else if (areaRange === '1200to1800') {
      filter.areaSqftNum = { $gte: 1200, $lte: 1800 };
    } else if (areaRange === 'above1800') {
      filter.areaSqftNum = { $gt: 1800 };
    }

    // Budget filter
    const budget = String(req.query.budget || '');
    if (budget === 'rent_under18k') {
      filter.listingType = 'rent';
      filter.rentMonthly = { $lte: 18000 };
    } else if (budget === 'rent_18kto30k') {
      filter.listingType = 'rent';
      filter.rentMonthly = { $gt: 18000, $lte: 30000 };
    } else if (budget === 'rent_above30k') {
      filter.listingType = 'rent';
      filter.rentMonthly = { $gt: 30000 };
    } else if (budget === 'sale_under75l') {
      filter.listingType = 'sale';
      filter.priceInLakhs = { $gt: 0, $lte: 75 };
    } else if (budget === 'sale_75lto120l') {
      filter.listingType = 'sale';
      filter.priceInLakhs = { $gt: 75, $lte: 120 };
    } else if (budget === 'sale_above120l') {
      filter.listingType = 'sale';
      filter.priceInLakhs = { $gt: 120 };
    }

    const docs = await PropertyMedia.find(filter).limit(45);
    const results = await Promise.all(
      docs.map(async (doc) => {
        const prop = serializeProperty(doc);
        const nearby = await findNearbyPlaces(prop, category, { skipLive: true });
        return {
          ...prop,
          nearestFacility: nearby.places[0] || null,
        };
      })
    );

    const filtered =
      maxDistanceKm && Number.isFinite(maxDistanceKm)
        ? results.filter(
            (p) => !p.nearestFacility || p.nearestFacility.distanceKm <= maxDistanceKm
          )
        : results;

    filtered.sort(
      (a, b) =>
        (a.nearestFacility?.distanceKm ?? 999) -
        (b.nearestFacility?.distanceKm ?? 999)
    );

    return res.status(200).json({
      success: true,
      districts: TAMIL_NADU_DISTRICTS.map((d) => d.name),
      categories: NEARBY_CATEGORIES,
      data: filtered,
    });
  } catch (error) {
    next(error);
  }
}

export async function getPropertyLocation(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    const doc = await PropertyMedia.findOne({ propertyId: req.params.id });
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }
    return res.status(200).json({
      success: true,
      data: serializeProperty(doc),
    });
  } catch (error) {
    next(error);
  }
}

export async function getPropertyNearbyPlaces(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    const doc = await PropertyMedia.findOne({ propertyId: req.params.id });
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    const category = String(req.query.category || 'bus_stop');
    const radiusKm = Number(req.query.radiusKm) || 5;
    const prop = serializeProperty(doc);
    const nearby = await findNearbyPlaces(prop, category, {
      radiusMeters: Math.min(15000, Math.max(1000, radiusKm * 1000)),
    });
    const filteredPlaces = (nearby.places || [])
      .filter((p) => Number.isFinite(Number(p.distanceKm)) && Number(p.distanceKm) <= radiusKm)
      .sort((a, b) => Number(a.distanceKm) - Number(b.distanceKm));

    return res.status(200).json({
      success: true,
      propertyId: prop.id,
      ...nearby,
      radiusKm,
      places: filteredPlaces,
    });
  } catch (error) {
    next(error);
  }
}

export async function getPropertyMedia(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    const doc = await PropertyMedia.findOne({ propertyId: req.params.id });
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        propertyId: doc.propertyId,
        photos: doc.photos,
        panoramas: doc.panoramas,
        models3d: doc.models3d,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function uploadPanoramaMedia(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    const doc = await PropertyMedia.findOne({ propertyId: req.params.id });
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a 360-degree panorama image file.',
      });
    }

    const roomName = (req.body.roomName || '').trim() || 'Room 360°';
    doc.panoramas.push({
      roomName,
      imageUrl: `/uploads/member3/${req.file.filename}`,
    });
    await doc.save();

    return res.status(201).json({
      success: true,
      message: `360° panorama added for "${roomName}".`,
      data: serializeProperty(doc),
    });
  } catch (error) {
    next(error);
  }
}

export async function upload3dModelMedia(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    const doc = await PropertyMedia.findOne({ propertyId: req.params.id });
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a .glb or .gltf 3D model file.',
      });
    }

    const title = (req.body.title || '').trim() || 'Property 3D Model';
    const format = req.file.originalname.toLowerCase().endsWith('.gltf')
      ? 'gltf'
      : 'glb';

    doc.models3d.push({
      title,
      modelUrl: `/uploads/member3/${req.file.filename}`,
      format,
    });
    await doc.save();

    return res.status(201).json({
      success: true,
      message: `3D model "${title}" uploaded.`,
      data: serializeProperty(doc),
    });
  } catch (error) {
    next(error);
  }
}

export async function deletePropertyMedia(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    const { id, mediaId } = req.params;
    const doc = await PropertyMedia.findOne({ propertyId: id });
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }

    let removedUrl = null;
    const panoIdx = doc.panoramas.findIndex((p) => String(p._id) === mediaId);
    if (panoIdx !== -1) {
      removedUrl = doc.panoramas[panoIdx].imageUrl;
      doc.panoramas.splice(panoIdx, 1);
    } else {
      const mIdx = doc.models3d.findIndex((m) => String(m._id) === mediaId);
      if (mIdx !== -1) {
        removedUrl = doc.models3d[mIdx].modelUrl;
        doc.models3d.splice(mIdx, 1);
      } else {
        return res.status(404).json({ success: false, message: 'Media item not found.' });
      }
    }

    if (removedUrl && removedUrl.startsWith('/uploads/member3/')) {
      const fullPath = path.join(env.uploadsDir, 'member3', path.basename(removedUrl));
      if (fs.existsSync(fullPath)) fs.unlink(fullPath, () => {});
    }

    await doc.save();
    return res.status(200).json({
      success: true,
      message: 'Media deleted successfully.',
      data: serializeProperty(doc),
    });
  } catch (error) {
    next(error);
  }
}

const ALLOWED_IMAGE_HOSTS = new Set([
  'images.unsplash.com',
  'pannellum.org',
  'cdn.jsdelivr.net',
  'threejs.org',
]);

export async function proxyPanoramaImage(req, res, next) {
  try {
    const rawUrl = String(req.query.url || '').trim();
    if (!rawUrl) {
      return res.status(400).json({ success: false, message: 'url is required' });
    }
    const parsed = new URL(rawUrl);
    if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname)) {
      return res.status(403).json({ success: false, message: 'Host not allowed' });
    }
    const upstream = await fetch(rawUrl);
    if (!upstream.ok) {
      return res.status(502).json({ success: false, message: 'Failed to load image' });
    }
    const ct = upstream.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', ct);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(buf);
  } catch (error) {
    next(error);
  }
}

export async function ipLocateEndpoint(req, res) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    let result = null;
    try {
      const resp = await fetch('http://ip-api.com/json/?fields=status,city,regionName,lat,lon', {
        signal: controller.signal,
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data?.status === 'success' && Number.isFinite(Number(data.lat)) && Number.isFinite(Number(data.lon))) {
          const matchedDist =
            TAMIL_NADU_DISTRICTS.find(
              (d) => d.name.toLowerCase() === String(data.city || '').toLowerCase()
            )?.name ||
            (String(data.regionName || '').toLowerCase().includes('tamil nadu') ? data.city : 'Chennai');
          result = {
            latitude: Number(data.lat),
            longitude: Number(data.lon),
            district: matchedDist || 'Chennai',
            locality: data.city || '',
            source: 'ip-network',
          };
        }
      }
    } finally {
      clearTimeout(timer);
    }

    if (!result) {
      return res.status(502).json({
        success: false,
        message: 'Unable to determine network location.',
      });
    }

    return res.status(200).json({ success: true, ...result });
  } catch {
    return res.status(502).json({
      success: false,
      message: 'Unable to determine network location.',
    });
  }
}

const nearbyProofCache = new Map();
const NEARBY_PROOF_TTL_MS = 15 * 60 * 1000;

export async function analyzeLocationMarketCost(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    const district = String(req.query.district || 'Dindigul').trim();
    const area = String(req.query.area || '').trim();
    const intent = ['rent', 'sale'].includes(String(req.query.intent).toLowerCase())
      ? String(req.query.intent).toLowerCase()
      : 'both';
    const bedrooms = Number(req.query.bedrooms) || 3;
    const sqft = Number(req.query.sqft) || 1500;

    const districtInfo = TAMIL_NADU_DISTRICTS.find(
      (d) => d.name.toLowerCase() === district.toLowerCase()
    );

    const baseFilter =
      district && district.toLowerCase() !== 'all'
        ? { district: new RegExp(`^${district}$`, 'i') }
        : {};
    const districtDocs = await PropertyMedia.find(baseFilter).limit(30);

    // Narrow down to the specific locality/area when selected
    const areaRegex = area ? new RegExp(area.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : null;
    const areaDocs = areaRegex
      ? districtDocs.filter((d) => areaRegex.test(d.area || '') || areaRegex.test(d.name || ''))
      : [];
    const docs = areaDocs.length > 0 ? areaDocs : districtDocs;

    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    // Anchor coordinates: use explicit GPS coords if provided, otherwise geocode locality
    let anchorLat = Number.isFinite(lat)
      ? lat
      : docs[0]?.latitude ?? districtInfo?.lat ?? 10.3673;
    let anchorLng = Number.isFinite(lng)
      ? lng
      : docs[0]?.longitude ?? districtInfo?.lng ?? 77.9803;

    if (!Number.isFinite(lat) && area) {
      try {
        const geoRes = await searchLocations(`${area}, ${district}`, intent);
        const exactPlace = geoRes.places?.find(
          (p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude)
        );
        if (exactPlace) {
          anchorLat = exactPlace.latitude;
          anchorLng = exactPlace.longitude;
        }
      } catch {
        // keep district/doc coordinates
      }
    }

    // Gather REAL live OpenStreetMap + OSRM nearby landmark proof (cached per locality for speed)
    const cacheKey = `${district.toLowerCase()}::${(area || '').toLowerCase()}::${anchorLat.toFixed(2)},${anchorLng.toFixed(2)}`;
    const cached = nearbyProofCache.get(cacheKey);
    let nearbyProof = [];
    if (cached && cached.expiresAt > Date.now()) {
      nearbyProof = cached.items;
    } else {
      const placeCtx = {
        latitude: anchorLat,
        longitude: anchorLng,
        district,
        location: area || district,
      };
      for (const [cat, rad, maxTake] of [
        ['bus_stop', 8000, 2],
        ['railway_station', 15000, 2],
        ['hospital', 8000, 2],
        ['school', 8000, 2],
        ['college', 12000, 2],
      ]) {
        const resNear = await findNearbyPlaces(placeCtx, cat, {
          skipLive: false,
          skipOverpass: true,
          radiusMeters: rad,
          liveOnly: true,
        });
        if (resNear.source === 'openstreetmap' && resNear.places.length > 0) {
          for (const p of resNear.places.slice(0, maxTake)) {
            nearbyProof.push({
              name: p.name,
              category: p.category,
              distanceKm: p.distanceKm,
              distanceType: p.distanceType,
            });
          }
        }
      }
      if (nearbyProof.length > 0) {
        nearbyProofCache.set(cacheKey, {
          items: nearbyProof,
          expiresAt: Date.now() + NEARBY_PROOF_TTL_MS,
        });
      }
    }

    const hasLiveNearby = nearbyProof.length > 0;

    const saleDocs = docs.filter((d) => d.listingType === 'sale' && d.priceInLakhs > 0);
    const rentDocs = docs.filter((d) => d.listingType === 'rent' && d.rentMonthly > 0);

    // Use district fallback if selected locality only has rent or only has sale listings
    const salePool =
      saleDocs.length > 0
        ? saleDocs
        : districtDocs.filter((d) => d.listingType === 'sale' && d.priceInLakhs > 0);
    const rentPool =
      rentDocs.length > 0
        ? rentDocs
        : districtDocs.filter((d) => d.listingType === 'rent' && d.rentMonthly > 0);

    const avgSaleLakhs =
      salePool.length > 0
        ? salePool.reduce((s, d) => s + d.priceInLakhs, 0) / salePool.length
        : 68;
    const avgSaleSqft =
      salePool.length > 0
        ? salePool.reduce((s, d) => s + (d.areaSqftNum || 1500), 0) / salePool.length
        : 1550;
    const pricePerSqft = Math.round((avgSaleLakhs * 100000) / avgSaleSqft);

    const avgRentMonthly =
      rentPool.length > 0
        ? rentPool.reduce((s, d) => s + d.rentMonthly, 0) / rentPool.length
        : 18500;
    const avgRentSqft =
      rentPool.length > 0
        ? rentPool.reduce((s, d) => s + (d.areaSqftNum || 1200), 0) / rentPool.length
        : 1200;

    const bhkFactor = bedrooms >= 4 ? 1.25 : bedrooms === 2 ? 0.82 : 1.0;
    const estSaleLakhs = Math.round(((pricePerSqft * sqft) / 100000) * bhkFactor);
    const estRent = Math.round(((avgRentMonthly / avgRentSqft) * sqft * bhkFactor) / 500) * 500;
    const rentalYield = Number(
      (((estRent * 12) / (estSaleLakhs * 100000)) * 100).toFixed(2)
    );

    const saleRange = `₹${Math.max(25, Math.round(estSaleLakhs * 0.88))}L – ₹${Math.round(
      estSaleLakhs * 1.15
    )}L`;
    const rentRange = `₹${Math.max(8000, Math.round((estRent * 0.85) / 500) * 500).toLocaleString(
      'en-IN'
    )} – ₹${(Math.round((estRent * 1.18) / 500) * 500).toLocaleString('en-IN')} / mo`;

    const placeLabel = area ? `${area}, ${district}` : `${district}, Tamil Nadu`;
    const benchmarkListings = docs.slice(0, 4).map((d) => ({
      name: d.name,
      area: d.area,
      listingType: d.listingType,
      priceLabel: d.priceLabel,
      areaSqft: d.areaSqft,
    }));

    let aiInsights = null;
    let source = 'statistical-estimate';

    const focusText =
      intent === 'rent'
        ? `focusing specifically on RENTING (${rentRange}, yield ~${rentalYield}%)`
        : intent === 'sale'
        ? `focusing specifically on BUYING / SALE (${saleRange}, ~₹${pricePerSqft}/sq.ft)`
        : `comparing both SALE (${saleRange}, ~₹${pricePerSqft}/sq.ft) and RENT (${rentRange}, yield ~${rentalYield}%)`;

    const proofContext = nearbyProof
      .map((p) => `${p.name} (~${p.distanceKm} km)`)
      .join(', ');
    const listingContext = benchmarkListings
      .map((b) => `${b.name}: ${b.priceLabel} (${b.areaSqft})`)
      .join('; ');

    const analysisPrompt = `Analyze residential real estate cost specifically for the locality "${placeLabel}" (${bedrooms} BHK, ${sqft} sq.ft), ${focusText}. Local proof in this exact area: Listings [${listingContext}]; Nearby landmarks [${proofContext}]. Explain clearly WHY this specific place costs this much using the local proof. Return ONLY valid JSON (no markdown) with keys: "demandOutlook" (short string), "drivers" (array of 3 concise evidence-backed strings explaining why ${placeLabel} has this price), "advice" (1 concise sentence tailored to a ${
      intent === 'rent' ? 'renter' : intent === 'sale' ? 'home buyer' : 'buyer or renter'
    }).`;

    // 1. Try Gemini free-tier text model first
    if (env.geminiApiKey) {
      try {
        const gResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            env.geminiTextModel
          )}:generateContent`,
          {
            method: 'POST',
            headers: {
              'x-goog-api-key': env.geminiApiKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: analysisPrompt }] }],
              generationConfig: { maxOutputTokens: 380, temperature: 0.35 },
            }),
          }
        );
        if (gResp.ok) {
          const gJson = await gResp.json();
          const rawText =
            gJson?.candidates?.[0]?.content?.parts
              ?.map((p) => p.text || '')
              .join('') || '';
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (parsed?.demandOutlook && Array.isArray(parsed?.drivers)) {
              aiInsights = parsed;
              source = 'gemini-3.5-flash-lite';
            }
          }
        }
      } catch {
        // fall through to Cloudflare or statistical estimate
      }
    }

    // (Cloudflare Workers AI is reserved exclusively for AI Interior Design image generation)

    if (!aiInsights) {
      aiInsights = {
        demandOutlook:
          pricePerSqft >= 5500
            ? `High Urban Demand in ${placeLabel}`
            : `Steady Residential Growth in ${placeLabel}`,
        drivers: [
          `Local benchmark rate in ${placeLabel} is ~₹${pricePerSqft.toLocaleString(
            'en-IN'
          )}/sq.ft based on ${benchmarkListings.length} active listing(s).`,
          nearbyProof[0]
            ? `Close to ${nearbyProof[0].name} (~${nearbyProof[0].distanceKm} km) and ${
                nearbyProof[1]?.name || 'local transit'
              }.`
            : `Strong neighborhood connectivity across ${district}.`,
          `Estimated gross rental yield in ${placeLabel} is ~${rentalYield}% per year.`,
        ],
        advice: `Compare listings in ${placeLabel} against nearby ${
          nearbyProof[1]?.name || 'transit hubs'
        } before finalizing your offer.`,
      };
    }

    return res.status(200).json({
      success: true,
      source,
      intent,
      location: placeLabel,
      availableAreas: districtInfo?.areas || [],
      bedrooms,
      sqft,
      metrics: {
        saleRange,
        avgPricePerSqft: pricePerSqft,
        rentRange,
        estimatedMonthlyRent: estRent,
        rentalYieldPercent: rentalYield,
        listingsAnalyzed: docs.length,
      },
      evidence: {
        benchmarkListings,
        nearbyProof,
        nearbySource: hasLiveNearby ? 'openstreetmap' : 'estimated-fallback',
      },
      insights: aiInsights,
    });
  } catch (error) {
    next(error);
  }
}

export async function reverseGeocodeEndpoint(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({
        success: false,
        message: 'Valid lat and lng query parameters are required.',
      });
    }
    const result = await reverseGeocodeCoords(lat, lng);
    if (!result) {
      return res.status(502).json({
        success: false,
        message: 'Could not detect place name from coordinates.',
      });
    }
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function predictPropertyFutureValue(req, res, next) {
  try {
    const {
      name = 'Property',
      location = 'Tamil Nadu',
      district = 'Tamil Nadu',
      listingType = 'sale',
      priceLabel = '',
      currentValue = 6500000,
      areaSqft = 1500,
      bedrooms = 3,
      nearbySummary = '',
    } = req.body || {};

    const safeVal = Math.max(500000, Number(currentValue) || 6500000);
    const safeSqft = Math.max(300, Number(areaSqft) || 1500);
    const isRent = String(listingType).toLowerCase() === 'rent';

    const prompt = `Predict realistic 5-year annual real estate appreciation for "${name}" in "${location}" (${district}, Tamil Nadu). Type: ${listingType}, Current price/rent: ${priceLabel || safeVal}, Area: ${safeSqft} sq.ft, Bedrooms: ${bedrooms} BHK. Nearby infrastructure: ${nearbySummary || 'Urban Tamil Nadu locality'}. Return ONLY valid JSON (no markdown) with exact keys: "conservativePct" (number 3-7), "expectedPct" (number 5-12), "highPct" (number 8-16), "outlook" (short 2-4 word label e.g. "Strong Steady Growth"), "drivers" (array of 3 concise sentences tailored to ${location}), "advice" (1 practical sentence for a ${isRent ? 'tenant or investor' : 'buyer or investor'}).`;

    let aiResult = null;
    let source = 'statistical-estimate';

    // 1. Live Gemini API first (when GEMINI_API_KEY is configured)
    if (env.geminiApiKey) {
      try {
        const gResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            env.geminiTextModel || 'gemini-2.0-flash'
          )}:generateContent`,
          {
            method: 'POST',
            headers: {
              'x-goog-api-key': env.geminiApiKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { maxOutputTokens: 360, temperature: 0.35 },
            }),
          }
        );
        if (gResp.ok) {
          const gJson = await gResp.json();
          const rawText =
            gJson?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
          const match = rawText.match(/\{[\s\S]*\}/);
          if (match) {
            const parsed = JSON.parse(match[0]);
            if (Number.isFinite(Number(parsed.expectedPct))) {
              aiResult = parsed;
              source = 'gemini-ai';
            }
          }
        }
      } catch {
        // fall through to Cloudflare AI or statistical estimate
      }
    }

    // (Cloudflare Workers AI is reserved exclusively for AI Interior Design image generation)

    const clamp = (n, min, max, fallback) => {
      const v = Number(n);
      return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
    };

    const growthRates = {
      conservative: Number(clamp(aiResult?.conservativePct, 3, 7, 4.8).toFixed(1)),
      expected: Number(clamp(aiResult?.expectedPct, 5, 13, 7.8).toFixed(1)),
      high: Number(clamp(aiResult?.highPct, 8, 17, 11.2).toFixed(1)),
    };

    return res.status(200).json({
      success: true,
      source,
      growthRates,
      outlook: aiResult?.outlook || 'Steady Regional Growth',
      drivers:
        Array.isArray(aiResult?.drivers) && aiResult.drivers.length > 0
          ? aiResult.drivers.slice(0, 3)
          : [
              `Residential demand across ${district} continues to benefit from improving road and transit access.`,
              `${bedrooms} BHK homes around ${safeSqft} sq.ft remain the most liquid resale segment.`,
              nearbySummary
                ? `Proximity to ${nearbySummary} supports long-term occupancy and capital appreciation.`
                : 'Proximity to schools, hospitals, and daily markets supports steady rental and resale demand.',
            ],
      advice:
        aiResult?.advice ||
        `Compare recent rates in ${location} and inspect connectivity before finalizing your 5-year plan.`,
    });
  } catch (error) {
    next(error);
  }
}

export async function aiRealEstateChat(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    const message = String(req.body?.message || '').trim();
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const currentPropertyId = String(req.body?.propertyId || '').trim();
    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }

    const lower = message.toLowerCase();

    // Load COMPLETE live MongoDB record for the currently open property (if any)
    let activeProp = null;
    if (currentPropertyId) {
      activeProp = await PropertyMedia.findOne({ propertyId: currentPropertyId }).lean();
    }

    const totalSqft = activeProp
      ? (() => {
          const m = String(activeProp.areaSqft || '').replace(/,/g, '').match(/\d+/);
          return m ? Math.max(400, Number(m[0])) : 1600;
        })()
      : 1600;
    const propName = activeProp?.name || 'this property';
    const propLoc = activeProp
      ? [activeProp.area, activeProp.district].filter(Boolean).join(', ')
      : '';
    const isSaleActive = activeProp?.listingType === 'sale';
    const salePriceInr = activeProp?.priceInLakhs ? activeProp.priceInLakhs * 100000 : null;
    const ratePerSqft =
      isSaleActive && salePriceInr && totalSqft > 0
        ? Math.round(salePriceInr / totalSqft)
        : null;

    // Build accurate, complete property dossier for Gemini AI + instant factual answers
    const activeDossier = activeProp
      ? [
          `Name: ${activeProp.name}`,
          `Type: ${activeProp.listingType === 'rent' ? 'For Rent' : 'For Sale'}`,
          `Price: ${activeProp.priceLabel}`,
          ratePerSqft ? `Rate: ~₹${ratePerSqft.toLocaleString('en-IN')}/sq.ft` : null,
          `Location: ${propLoc}, Tamil Nadu`,
          `Built-up Area: ${activeProp.areaSqft || `${totalSqft} sq.ft`}`,
          activeProp.bedrooms ? `Bedrooms: ${activeProp.bedrooms} BHK` : null,
          activeProp.bathrooms ? `Bathrooms: ${activeProp.bathrooms}` : null,
          activeProp.facing ? `Facing: ${activeProp.facing}` : null,
          activeProp.furnishing ? `Furnishing: ${activeProp.furnishing}` : null,
          activeProp.parking ? `Parking: ${activeProp.parking}` : null,
          Array.isArray(activeProp.highlights) && activeProp.highlights.length > 0
            ? `Highlights: ${activeProp.highlights.join(', ')}`
            : null,
          activeProp.description ? `Description: ${activeProp.description}` : null,
        ]
          .filter(Boolean)
          .join(' | ')
      : '';

    // Exact Room-by-Room Square Feet & Dimensions helper for 3D Walkthrough
    let roomDimsNote = '';
    const asksRoomSize =
      /\b(sq\.?\s*ft|square\s*feet|size|dimension|dimensions|measurement|area\s*of|how\s*big|floor\s*plan|room\s*size|room\s*sizes|length|width)\b/i.test(lower) &&
      !/\b(per\s*sq|price\s*per|rate\s*per|cost\s*per)\b/i.test(lower);
    if (asksRoomSize) {
      const scale = totalSqft / 1600;
      const fmt = (ftW, ftL) => {
        const w = Math.max(6, Math.round(ftW * Math.sqrt(scale)));
        const l = Math.max(6, Math.round(ftL * Math.sqrt(scale)));
        return `${w} × ${l} ft (~${w * l} sq.ft)`;
      };
      const rooms = {
        living: `Living Room: ${fmt(16, 12)}`,
        dining: `Dining Area: ${fmt(11, 10)}`,
        kitchen: `Kitchen: ${fmt(11, 9)}`,
        study: `Study / Guest Room: ${fmt(11, 10)}`,
        foyer: `Foyer & Entry: ${fmt(8, 7)}`,
        master: `Master Bedroom: ${fmt(14, 12)}`,
        bedroom2: `Bedroom 2: ${fmt(12, 11)}`,
        bathroom: `Spa Bathroom: ${fmt(8, 6)}`,
        balcony: `Balcony: ${fmt(14, 5)}`,
        rooftop: `Rooftop Terrace: ${fmt(28, 18)}`,
        pool: `Pool & Deck: ${fmt(16, 12)}`,
      };
      const hitKey = Object.keys(rooms).find((k) => lower.includes(k) || (k === 'master' && lower.includes('master bed')) || (k === 'bathroom' && lower.includes('bath')) || (k === 'rooftop' && lower.includes('terrace')));
      if (hitKey) {
        roomDimsNote = `For ${propName} (~${totalSqft} sq.ft total), estimated ${rooms[hitKey]}.`;
      } else {
        roomDimsNote = `Estimated 3D room sizes for ${propName} (~${totalSqft} sq.ft total):\n• ${rooms.living}\n• ${rooms.dining}\n• ${rooms.kitchen}\n• ${rooms.master}\n• ${rooms.bedroom2}\n• ${rooms.study}\n• ${rooms.bathroom}\n• ${rooms.balcony}\n• ${rooms.foyer}`;
      }
    }

    // Direct accurate factual answers for ANY specific question about the open house
    let directAnswer = '';
    if (activeProp) {
      if (/\b(price|cost|rate|budget|how much|rent|deposit|per sq)\b/i.test(lower) && !asksRoomSize && !/\bemi\b/i.test(lower)) {
        directAnswer = `${activeProp.name} is listed ${activeProp.listingType === 'rent' ? 'for rent' : 'for sale'} at ${activeProp.priceLabel}${ratePerSqft ? ` (~₹${ratePerSqft.toLocaleString('en-IN')} / sq.ft for ${activeProp.areaSqft})` : ''}.${activeProp.listingType === 'rent' ? ' Standard rental deposits are typically 4–6 months rent.' : ''}`;
      } else if (/\b(bed|bath|bhk|bedroom|bathroom|washroom|toilet)\b/i.test(lower) && !asksRoomSize) {
        directAnswer = `${activeProp.name} offers ${activeProp.bedrooms || 3} Bedrooms (${activeProp.bedrooms || 3} BHK) and ${activeProp.bathrooms || 2} Bathrooms across ${activeProp.areaSqft || `${totalSqft} sq.ft`}.`;
      } else if (/\b(facing|vastu|direction|east|west|north|south)\b/i.test(lower)) {
        directAnswer = `${activeProp.name} is ${activeProp.facing || 'East-facing'}. It is designed for strong natural daylight and cross-ventilation.`;
      } else if (/\b(parking|car|bike|garage)\b/i.test(lower)) {
        directAnswer = `Parking for ${activeProp.name}: ${activeProp.parking || 'Covered car & bike parking available inside the compound gate.'}`;
      } else if (/\b(furnish|furniture|empty|semi|fully)\b/i.test(lower)) {
        directAnswer = `${activeProp.name} is currently ${activeProp.furnishing || 'Semi-Furnished'}. Inside the 3D Walkthrough, you can toggle Furnished / Empty and use Arrange to move, rotate, or recolor furniture live!`;
      } else if (/\b(highlight|feature|amenity|amenities|detail|details|about|overview|tell me)\b/i.test(lower)) {
        const hl = Array.isArray(activeProp.highlights) && activeProp.highlights.length > 0 ? activeProp.highlights.join(', ') : '3D Walkthrough, 360° Room Tour, Live Map & Nearby Places';
        directAnswer = `${activeProp.name} (${propLoc}) — ${activeProp.priceLabel}, ${activeProp.bedrooms || 3} BHK, ${activeProp.bathrooms || 2} Bath, ${activeProp.areaSqft}. Key highlights: ${hl}.${activeProp.description ? ` ${activeProp.description}` : ''}`;
      } else if (/\b(where|location|address|district|area|place)\b/i.test(lower)) {
        directAnswer = `${activeProp.name} is located in ${propLoc}, Tamil Nadu. Open the Map & Nearby Places tab to view exact pins, walking/driving ETAs, and radius filtering (1k / 3k / 5k / 10k).`;
      } else if (/\b(visit|book|enquir|contact|owner|call|schedule)\b/i.test(lower)) {
        directAnswer = `To contact the owner or book a visit for ${activeProp.name}, click "Send Enquiry / Book Visit" at the top of the property page — you can choose your preferred date & time slot!`;
      } else if (/\b(nearby|school|hospital|bus|rail|metro|bank|shop|restaurant|park|fuel)\b/i.test(lower) && Number.isFinite(activeProp.latitude) && Number.isFinite(activeProp.longitude)) {
        const cat = /school|college/i.test(lower) ? 'school' : /hospital|clinic/i.test(lower) ? 'hospital' : /rail|train|metro/i.test(lower) ? 'railway_station' : /bank|atm/i.test(lower) ? 'bank' : /shop|mall|market/i.test(lower) ? 'supermarket' : /food|restaurant|cafe/i.test(lower) ? 'restaurant' : /park/i.test(lower) ? 'park' : /fuel|petrol/i.test(lower) ? 'fuel' : 'bus_stop';
        const nearRes = await findNearbyPlaces(
          { latitude: activeProp.latitude, longitude: activeProp.longitude, location: propLoc },
          cat,
          { radiusMeters: 5000, skipOverpass: true }
        );
        const top = (nearRes?.places || []).slice(0, 3);
        if (top.length > 0) {
          directAnswer = `Nearest ${nearRes.categoryLabel || cat} around ${activeProp.name}:\n${top.map((p) => `• ${p.name} (~${p.distanceKm} km)`).join('\n')}`;
        }
      } else if (/\b(future|appreciation|growth|value|invest|5 year)\b/i.test(lower)) {
        directAnswer = isSaleActive && salePriceInr
          ? `At a steady 7.8% annual growth rate, ${activeProp.name} (currently ${activeProp.priceLabel}) could reach ~₹${((salePriceInr * Math.pow(1.078, 5)) / 100000).toFixed(1)} Lakhs in 5 years. Open the Future Value tab on this property to explore Conservative, Expected & High Growth scenarios!`
          : `For rental homes, focus on commute distance, water supply & nearby schools. Future Value forecasts are available on For Sale properties.`;
      }
    }

    // Parse district, rent/sale intent, bedrooms & budget directly from natural language
    const matchedDistrict = TAMIL_NADU_DISTRICTS.find((d) =>
      lower.includes(d.name.toLowerCase())
    )?.name;
    const intent = /\b(rent|rental|lease|to let|to-let|\/mo|monthly)\b/i.test(lower)
      ? 'rent'
      : /\b(buy|sale|purchase|invest|emi|lakh|lakhs|cr|crore)\b/i.test(lower)
      ? 'sale'
      : null;
    const bhkMatch = lower.match(/\b([1-5])\s*bhk\b/);
    const wantedBhk = bhkMatch ? Number(bhkMatch[1]) : null;

    // Extract budget if mentioned (e.g. "under 60 lakhs", "below 20000", "under 1.2 cr")
    let maxLakhs = null;
    let maxRent = null;
    const crMatch = lower.match(/(?:under|below|max|within|upto|up to)?\s*([\d.]+)\s*(?:cr|crore)/);
    const lakhMatch = lower.match(/(?:under|below|max|within|upto|up to)?\s*([\d.]+)\s*(?:l|lac|lakh|lakhs)/);
    const rentMatch = lower.match(/(?:under|below|max|within|upto|up to)\s*(?:rs\.?|₹)?\s*([\d,]{4,6})/);
    if (crMatch) maxLakhs = parseFloat(crMatch[1]) * 100;
    else if (lakhMatch) maxLakhs = parseFloat(lakhMatch[1]);
    if (rentMatch && (intent === 'rent' || Number(rentMatch[1].replace(/,/g, '')) <= 100000)) {
      maxRent = Number(rentMatch[1].replace(/,/g, ''));
    }

    // Search real MongoDB Tamil Nadu listings when query looks like a house search
    const looksLikeSearch = Boolean(
      matchedDistrict ||
        intent ||
        wantedBhk ||
        maxLakhs ||
        maxRent ||
        /\b(house|home|villa|flat|apartment|property|properties|room|find|show|suggest|search)\b/i.test(lower)
    );

    let matchedProperties = [];
    if (looksLikeSearch) {
      const filter = {};
      if (matchedDistrict) filter.district = new RegExp(`^${matchedDistrict}$`, 'i');
      if (intent) filter.listingType = intent;
      if (wantedBhk) filter.bedrooms = wantedBhk;
      if (intent === 'sale' && maxLakhs) filter.priceInLakhs = { $lte: maxLakhs };
      if (intent === 'rent' && maxRent) filter.rentMonthly = { $lte: maxRent };

      let docs = await PropertyMedia.find(filter).limit(4).lean();
      if (docs.length === 0 && matchedDistrict) {
        const relaxed = { district: new RegExp(`^${matchedDistrict}$`, 'i') };
        if (intent) relaxed.listingType = intent;
        docs = await PropertyMedia.find(relaxed).limit(4).lean();
      }
      matchedProperties = docs.map((d) => ({
        id: d.propertyId || String(d._id),
        name: d.name,
        district: d.district,
        location: d.area ? `${d.area}, ${d.district}` : d.district,
        listingType: d.listingType,
        priceLabel: d.priceLabel,
        bedrooms: d.bedrooms,
        areaSqft: d.areaSqft,
        photo: d.photos?.[0] || '',
      }));
    }

    // Quick exact EMI calculation helper (uses mentioned amount OR currently open property price!)
    let emiCalcNote = '';
    if (/\bemi\b/i.test(lower)) {
      const pLakhs =
        maxLakhs ||
        (crMatch ? parseFloat(crMatch[1]) * 100 : null) ||
        (lakhMatch ? parseFloat(lakhMatch[1]) : null) ||
        (activeProp?.listingType === 'sale' && activeProp?.priceInLakhs ? activeProp.priceInLakhs : null);
      if (pLakhs) {
        const principal = pLakhs * 100000 * 0.8; // 80% loan (20% down payment)
        const r = 8.6 / 12 / 100;
        const n = 240;
        const emi = Math.round((principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
        emiCalcNote = `For ${activeProp && !maxLakhs && !crMatch && !lakhMatch ? activeProp.name : `a ₹${pLakhs}L property`} (₹${pLakhs}L, 20% down payment, 8.6% interest, 20 years), estimated EMI is ₹${emi.toLocaleString('en-IN')}/month.`;
      }
    }

    const propsSummary = matchedProperties
      .map((p) => `${p.name} (${p.listingType}, ${p.priceLabel}, ${p.bedrooms} BHK, ${p.location})`)
      .join('; ');

    const systemPrompt = `You are NestView AI, an accurate, helpful Tamil Nadu real-estate assistant inside the NestView 3D smart property app. IMPORTANT: Reply ONLY in English if the user writes in English; reply in Tamil only if the user writes in Tamil; reply in Hindi only if the user writes in Hindi. Answer ANY question about the house accurately using ONLY the exact property data provided below. Keep replies clear and concise (2-4 sentences). ${
      activeDossier ? `CURRENTLY OPEN HOUSE: ${activeDossier}.` : ''
    } ${
      directAnswer ? `Verified fact: ${directAnswer}` : ''
    } ${
      roomDimsNote ? `Room size reference: ${roomDimsNote}` : ''
    } ${
      emiCalcNote ? `Exact EMI helper: ${emiCalcNote}` : ''
    } ${
      propsSummary
        ? `Matching live listings found right now (clickable cards are ALREADY displayed below your message): ${propsSummary}.`
        : ''
    }`;

    let reply = '';
    let source = 'smart-assistant';

    // 1. Live Google Gemini API (Cloudflare is reserved strictly for Interior Design image generation)
    if (env.geminiApiKey) {
      try {
        const gHistory = history
          .filter((h) => h?.role && h?.content)
          .map((h) => `${h.role === 'assistant' ? 'Assistant' : 'User'}: ${String(h.content).slice(0, 400)}`)
          .join('\n');
        const gPrompt = `${systemPrompt}${gHistory ? `\n\nRecent chat:\n${gHistory}` : ''}\n\nUser: ${message}`;
        const gResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            env.geminiTextModel || 'gemini-2.0-flash'
          )}:generateContent`,
          {
            method: 'POST',
            headers: {
              'x-goog-api-key': env.geminiApiKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: gPrompt }] }],
              generationConfig: { maxOutputTokens: 320, temperature: 0.45 },
            }),
          }
        );
        if (gResp.ok) {
          const gJson = await gResp.json();
          const text =
            gJson?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';
          if (text) {
            reply = text;
            source = 'gemini-ai';
          }
        }
      } catch {
        // fall through to smart fallback
      }
    }

    // 2. Clean accurate local fallback (handles ANY open house question!)
    if (!reply) {
      if (roomDimsNote) {
        reply = `${roomDimsNote}\n\n(Estimated proportionally from the listing's total built-up area to guide your 3D Walkthrough & Furniture Arrange.)`;
      } else if (directAnswer) {
        reply = directAnswer;
      } else if (emiCalcNote) {
        reply = `${emiCalcNote} Open the EMI Calculator tab to customize down payment, interest rate, and tenure.`;
      } else if (matchedProperties.length > 0) {
        reply = `I found ${matchedProperties.length} matching ${intent === 'rent' ? 'rental' : intent === 'sale' ? 'for-sale' : ''} home${matchedProperties.length > 1 ? 's' : ''}${matchedDistrict ? ` in ${matchedDistrict}` : ''}. Click any card below to open its 3D Walkthrough, 360° Tour, and Map details!`;
      } else {
        reply =
          'Ask me anything about the open house (price, facing, parking, bedrooms, room sizes, EMI, 5-year future value, nearby schools/hospitals) or search homes across all 38 Tamil Nadu districts!';
      }
    }

    return res.status(200).json({
      success: true,
      source,
      reply,
      properties: matchedProperties,
      suggestedSearch: {
        district: matchedDistrict || null,
        listingType: intent || null,
        bedrooms: wantedBhk || null,
      },
    });
  } catch (error) {
    next(error);
  }
}

const COMPARE_CATEGORIES = [
  { key: 'school', label: 'Schools' },
  { key: 'hospital', label: 'Hospitals' },
  { key: 'bus_stop', label: 'Transit / Bus' },
  { key: 'bank', label: 'Banks & ATMs' },
  { key: 'supermarket', label: 'Supermarkets' },
];

function parseNumericArea(areaStr) {
  const m = String(areaStr || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : 0;
}

function parseNumericPriceValue(prop) {
  if (Number.isFinite(Number(prop?.priceValue)) && Number(prop.priceValue) > 0) {
    return Number(prop.priceValue);
  }
  const s = String(prop?.priceLabel || prop?.price || '').toLowerCase();
  const numMatch = s.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return 0;
  const n = Number(numMatch[1]);
  if (s.includes('cr')) return Math.round(n * 10000000);
  if (s.includes('lakh') || s.includes('lac')) return Math.round(n * 100000);
  if (s.includes('k')) return Math.round(n * 1000);
  return Math.round(n);
}

/**
 * POST /api/ai/compare
 * Compares 2-3 properties with ALL specs + LIVE nearby amenities (schools, hospitals,
 * transit, banks, supermarkets) within radiusKm, powered by Google Gemini AI when
 * GEMINI_API_KEY is configured (with a smart statistical fallback otherwise).
 */
export async function aiCompareProperties(req, res, next) {
  try {
    await ensureTamilNaduSeeded();
    const {
      propertyIds = [],
      properties: clientProperties = [],
      radiusKm: rawRadius = 3,
    } = req.body || {};

    const radiusKm = Math.min(10, Math.max(1, Number(rawRadius) || 3));
    const ids = (Array.isArray(propertyIds) ? propertyIds : []).slice(0, 3).map(String);
    const clientList = Array.isArray(clientProperties) ? clientProperties.slice(0, 3) : [];

    // Resolve full property objects from MongoDB (with fallback to client payload)
    const resolved = [];
    const targetIds = ids.length > 0 ? ids : clientList.map((p) => String(p?.id || ''));

    for (let i = 0; i < Math.min(3, targetIds.length); i++) {
      const pid = targetIds[i];
      const fallbackObj = clientList.find((p) => String(p?.id || '') === pid) || clientList[i] || null;
      let doc = null;
      if (pid) {
        try {
          doc = await PropertyMedia.findOne({ propertyId: pid });
        } catch {
          doc = null;
        }
      }
      const prop = doc ? serializeProperty(doc) : fallbackObj;
      if (prop) resolved.push(prop);
    }

    if (resolved.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Select at least 2 properties to compare.',
      });
    }

    const types = new Set(resolved.map((p) => String(p.listingType || 'sale').toLowerCase()));
    if (types.size > 1) {
      return res.status(400).json({
        success: false,
        message: 'You can only compare Sale with Sale properties or Rent with Rent properties.',
      });
    }

    // Fetch LIVE nearby places for every property & every key category in parallel
    const enriched = await Promise.all(
      resolved.map(async (prop) => {
        const nearbyEntries = await Promise.all(
          COMPARE_CATEGORIES.map(async ({ key, label }) => {
            try {
              const result = await findNearbyPlaces(prop, key, {
                radiusMeters: Math.min(10000, Math.max(1000, radiusKm * 1000)),
              });
              const places = (result?.places || [])
                .filter(
                  (pl) =>
                    Number.isFinite(Number(pl.distanceKm)) &&
                    Number(pl.distanceKm) <= radiusKm
                )
                .sort((a, b) => Number(a.distanceKm) - Number(b.distanceKm));
              return [
                key,
                {
                  label,
                  count: places.length,
                  nearest: places[0]
                    ? { name: places[0].name, distanceKm: Number(places[0].distanceKm.toFixed(2)) }
                    : null,
                  top: places.slice(0, 4).map((pl) => ({
                    name: pl.name,
                    distanceKm: Number(pl.distanceKm.toFixed(2)),
                  })),
                  source: result?.source || 'live',
                },
              ];
            } catch {
              return [
                key,
                { label, count: 0, nearest: null, top: [], source: 'unavailable' },
              ];
            }
          })
        );

        const nearby = Object.fromEntries(nearbyEntries);
        const areaNum = parseNumericArea(prop.areaSqft);
        const priceNum = parseNumericPriceValue(prop);
        const pricePerSqft =
          areaNum > 0 && priceNum > 0 ? Math.round(priceNum / areaNum) : null;
        const totalAmenities = Object.values(nearby).reduce(
          (acc, cat) => acc + (cat?.count || 0),
          0
        );

        return {
          ...prop,
          areaNum,
          priceNum,
          pricePerSqft,
          totalAmenities,
          nearby,
        };
      })
    );

    // Deterministic scores for reliable baseline & fallback
    const bestValueItem = [...enriched]
      .filter((p) => p.pricePerSqft > 0)
      .sort((a, b) => a.pricePerSqft - b.pricePerSqft)[0] || enriched[0];

    const bestSchoolsItem = [...enriched].sort((a, b) => {
      const diff = (b.nearby.school?.count || 0) - (a.nearby.school?.count || 0);
      if (diff !== 0) return diff;
      const dA = a.nearby.school?.nearest?.distanceKm ?? 99;
      const dB = b.nearby.school?.nearest?.distanceKm ?? 99;
      return dA - dB;
    })[0];

    const bestTransitItem = [...enriched].sort((a, b) => {
      const diff = (b.nearby.bus_stop?.count || 0) - (a.nearby.bus_stop?.count || 0);
      if (diff !== 0) return diff;
      const dA = a.nearby.bus_stop?.nearest?.distanceKm ?? 99;
      const dB = b.nearby.bus_stop?.nearest?.distanceKm ?? 99;
      return dA - dB;
    })[0];

    const scoredLocal = enriched.map((p) => {
      let score = 58;
      if (p.id === bestValueItem?.id) score += 14;
      if (p.id === bestSchoolsItem?.id) score += 10;
      if (p.id === bestTransitItem?.id) score += 8;
      score += Math.min(12, Math.round(p.totalAmenities * 0.6));
      if ((p.bedrooms || 0) >= 3) score += 4;
      if (/east|north/i.test(String(p.facing || ''))) score += 3;
      if (String(p.furnishing || '').toLowerCase().includes('full')) score += 3;
      score = Math.max(52, Math.min(98, score));

      const pros = [];
      const cons = [];
      if (p.pricePerSqft) {
        pros.push(
          p.id === bestValueItem?.id
            ? `Lowest rate at ₹${p.pricePerSqft.toLocaleString('en-IN')}/sq.ft`
            : `₹${p.pricePerSqft.toLocaleString('en-IN')}/sq.ft (${p.listingType === 'rent' ? 'rent' : 'sale'})`
        );
      }
      if ((p.nearby.school?.count || 0) > 0) {
        pros.push(
          `${p.nearby.school.count} school${p.nearby.school.count > 1 ? 's' : ''} within ${radiusKm} km (nearest ${p.nearby.school.nearest.distanceKm} km)`
        );
      } else {
        cons.push(`No schools mapped inside ${radiusKm} km`);
      }
      if ((p.nearby.hospital?.count || 0) > 0) {
        pros.push(
          `${p.nearby.hospital.count} hospital${p.nearby.hospital.count > 1 ? 's' : ''} nearby (nearest ${p.nearby.hospital.nearest.distanceKm} km)`
        );
      } else {
        cons.push(`Limited hospital options inside ${radiusKm} km`);
      }
      if ((p.nearby.bus_stop?.count || 0) > 0) {
        pros.push(`Good transit: ${p.nearby.bus_stop.count} bus stops nearby`);
      } else {
        cons.push(`Fewer transit stops within ${radiusKm} km`);
      }
      if (p.id !== bestValueItem?.id && bestValueItem?.pricePerSqft && p.pricePerSqft > bestValueItem.pricePerSqft) {
        const diffPct = Math.round(
          ((p.pricePerSqft - bestValueItem.pricePerSqft) / bestValueItem.pricePerSqft) * 100
        );
        if (diffPct > 0) cons.push(`~${diffPct}% costlier per sq.ft than ${bestValueItem.name}`);
      }
      if (cons.length === 0) cons.push('Verify exact water supply & society maintenance in person');

      return {
        propertyId: p.id,
        score,
        bestFor:
          p.id === bestSchoolsItem?.id
            ? 'Families & Schools'
            : p.id === bestValueItem?.id
            ? 'Best Value Buyers'
            : p.id === bestTransitItem?.id
            ? 'Daily Commuters'
            : 'Balanced Lifestyle',
        pros: pros.slice(0, 3),
        cons: cons.slice(0, 2),
      };
    });

    const bestOverallLocal = [...scoredLocal].sort((a, b) => b.score - a.score)[0];
    const bestOverallProp = enriched.find((p) => p.id === bestOverallLocal?.propertyId) || enriched[0];

    let analysis = {
      source: 'smart-local-analysis',
      winnerId: bestOverallProp.id,
      winnerName: bestOverallProp.name,
      summary: `${bestOverallProp.name} leads overall inside ${radiusKm} km with ${bestOverallProp.totalAmenities} mapped nearby amenities (${bestOverallProp.nearby.school?.count || 0} schools, ${bestOverallProp.nearby.hospital?.count || 0} hospitals, ${bestOverallProp.nearby.bus_stop?.count || 0} bus stops). ${bestValueItem.name} offers the strongest rate per sq.ft.`,
      categories: {
        bestOverall: {
          propertyId: bestOverallProp.id,
          propertyName: bestOverallProp.name,
          reason: `Highest combined livability & amenity score (${bestOverallLocal.score}/100) within ${radiusKm} km.`,
        },
        bestValue: {
          propertyId: bestValueItem.id,
          propertyName: bestValueItem.name,
          reason: bestValueItem.pricePerSqft
            ? `₹${bestValueItem.pricePerSqft.toLocaleString('en-IN')} / sq.ft — best value among selected homes.`
            : `${bestValueItem.priceLabel} with ${bestValueItem.areaSqft}.`,
        },
        bestSchools: {
          propertyId: bestSchoolsItem.id,
          propertyName: bestSchoolsItem.name,
          reason: `${bestSchoolsItem.nearby.school?.count || 0} schools within ${radiusKm} km${bestSchoolsItem.nearby.school?.nearest ? ` (nearest: ${bestSchoolsItem.nearby.school.nearest.name}, ${bestSchoolsItem.nearby.school.nearest.distanceKm} km)` : ''}.`,
        },
        bestTransit: {
          propertyId: bestTransitItem.id,
          propertyName: bestTransitItem.name,
          reason: `${bestTransitItem.nearby.bus_stop?.count || 0} bus stops within ${radiusKm} km${bestTransitItem.nearby.bus_stop?.nearest ? ` (nearest: ${bestTransitItem.nearby.bus_stop.nearest.distanceKm} km)` : ''}.`,
        },
      },
      perProperty: scoredLocal,
    };

    // Upgrade with LIVE Google Gemini API when GEMINI_API_KEY is configured
    if (env.geminiApiKey) {
      const compactSummary = enriched.map((p) => ({
        id: p.id,
        name: p.name,
        district: p.district,
        location: p.location,
        listingType: p.listingType,
        price: p.priceLabel,
        pricePerSqft: p.pricePerSqft,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        areaSqft: p.areaSqft,
        facing: p.facing,
        furnishing: p.furnishing,
        parking: p.parking,
        highlights: p.highlights || [],
        nearbyWithinKm: radiusKm,
        schools: { count: p.nearby.school?.count || 0, nearest: p.nearby.school?.nearest, top: p.nearby.school?.top?.map((x) => `${x.name} (${x.distanceKm}km)`) },
        hospitals: { count: p.nearby.hospital?.count || 0, nearest: p.nearby.hospital?.nearest },
        transit: { count: p.nearby.bus_stop?.count || 0, nearest: p.nearby.bus_stop?.nearest },
        banks: { count: p.nearby.bank?.count || 0, nearest: p.nearby.bank?.nearest },
        supermarkets: { count: p.nearby.supermarket?.count || 0, nearest: p.nearby.supermarket?.nearest },
      }));

      const prompt = `You are NestView, an expert Tamil Nadu real-estate comparison advisor. Compare these properties honestly using their exact live data (radius ${radiusKm} km):\n${JSON.stringify(compactSummary)}\n\nReturn ONLY valid JSON (no markdown fences) with exact shape:\n{"winnerId":"<id>","summary":"<2 crisp sentences comparing price, schools, hospitals & transit>","categories":{"bestOverall":{"propertyId":"<id>","reason":"<short>"},"bestValue":{"propertyId":"<id>","reason":"<short>"},"bestSchools":{"propertyId":"<id>","reason":"<short>"},"bestTransit":{"propertyId":"<id>","reason":"<short>"}},"perProperty":[{"propertyId":"<id>","score":85,"bestFor":"<2-3 words>","pros":["<short>","<short>","<short>"],"cons":["<short>","<short>"]}]}`;

      try {
        const gResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            env.geminiTextModel || 'gemini-2.0-flash'
          )}:generateContent`,
          {
            method: 'POST',
            headers: {
              'x-goog-api-key': env.geminiApiKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { maxOutputTokens: 700, temperature: 0.3 },
            }),
          }
        );
        if (gResp.ok) {
          const gJson = await gResp.json();
          const rawText =
            gJson?.candidates?.[0]?.content?.parts?.map((pt) => pt.text || '').join('') || '';
          const match = rawText.match(/\{[\s\S]*\}/);
          if (match) {
            const parsed = JSON.parse(match[0]);
            const byId = new Map(enriched.map((p) => [p.id, p]));
            const winner = byId.get(parsed.winnerId) || bestOverallProp;
            const enrichCat = (catKey, fallback) => {
              const item = parsed?.categories?.[catKey];
              const prop = item ? byId.get(item.propertyId) : null;
              return prop
                ? {
                    propertyId: prop.id,
                    propertyName: prop.name,
                    reason: item.reason || fallback.reason,
                  }
                : fallback;
            };

            analysis = {
              source: 'gemini-ai',
              winnerId: winner.id,
              winnerName: winner.name,
              summary: parsed.summary || analysis.summary,
              categories: {
                bestOverall: enrichCat('bestOverall', analysis.categories.bestOverall),
                bestValue: enrichCat('bestValue', analysis.categories.bestValue),
                bestSchools: enrichCat('bestSchools', analysis.categories.bestSchools),
                bestTransit: enrichCat('bestTransit', analysis.categories.bestTransit),
              },
              perProperty:
                Array.isArray(parsed.perProperty) && parsed.perProperty.length === enriched.length
                  ? parsed.perProperty.map((item, idx) => ({
                      propertyId: item.propertyId || enriched[idx].id,
                      score: Math.max(50, Math.min(99, Number(item.score) || scoredLocal[idx].score)),
                      bestFor: item.bestFor || scoredLocal[idx].bestFor,
                      pros: Array.isArray(item.pros) && item.pros.length ? item.pros.slice(0, 3) : scoredLocal[idx].pros,
                      cons: Array.isArray(item.cons) && item.cons.length ? item.cons.slice(0, 2) : scoredLocal[idx].cons,
                    }))
                  : scoredLocal,
            };
          }
        }
      } catch {
        // Keep smart-local-analysis fallback cleanly
      }
    }

    return res.status(200).json({
      success: true,
      radiusKm,
      properties: enriched,
      analysis,
    });
  } catch (error) {
    next(error);
  }
}

const TRANSLATION_CACHE = new Map();
const MAX_CACHE_ENTRIES = 6000;

async function translateSingleText(text, targetLang) {
  const key = `${targetLang}::${text}`;
  if (TRANSLATION_CACHE.has(key)) return TRANSLATION_CACHE.get(key);

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=en|${encodeURIComponent(targetLang)}`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'NestView360/1.0' },
    });
    if (!resp.ok) return text;
    const json = await resp.json();
    const translated = json?.responseData?.translatedText || '';
    // Ignore quota warning messages returned as text
    if (
      !translated ||
      !translated.trim() ||
      /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(translated)
    ) {
      return text;
    }
    const out = translated.trim();
    if (TRANSLATION_CACHE.size >= MAX_CACHE_ENTRIES) {
      TRANSLATION_CACHE.clear();
    }
    TRANSLATION_CACHE.set(key, out);
    return out;
  } catch {
    return text;
  }
}

/**
 * POST /api/translate
 * Translates an array of visible UI strings from English to Tamil ('ta') or Hindi ('hi')
 * with server-side caching so full-page switching is fast & consistent.
 */
export async function translateBatchEndpoint(req, res) {
  try {
    const targetLang = String(req.body?.targetLang || '').toLowerCase();
    const texts = Array.isArray(req.body?.texts) ? req.body.texts : [];

    if (!['ta', 'hi'].includes(targetLang) || texts.length === 0) {
      return res.status(200).json({ success: true, translations: {} });
    }

    const unique = [
      ...new Set(
        texts
          .map((t) => String(t || '').trim())
          .filter((t) => t.length >= 2 && t.length <= 400 && /[A-Za-z]/.test(t))
      ),
    ].slice(0, 120);

    const translations = {};
    // Translate in small parallel batches of 10 for speed & stability
    for (let i = 0; i < unique.length; i += 10) {
      const batch = unique.slice(i, i + 10);
      const results = await Promise.all(
        batch.map((txt) => translateSingleText(txt, targetLang))
      );
      batch.forEach((txt, idx) => {
        translations[txt] = results[idx];
      });
    }

    return res.status(200).json({
      success: true,
      targetLang,
      translations,
    });
  } catch {
    return res.status(200).json({ success: true, translations: {} });
  }
}
