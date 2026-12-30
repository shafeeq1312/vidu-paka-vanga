import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import PropertyMedia from '../models/PropertyMedia.js';

const require = createRequire(import.meta.url);
const M2Property = require('../Models/Property.js');
import { env } from '../config/env.js';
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
    const maxKm = Number(req.query.maxDistanceKm) || 25;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({
        success: false,
        message: 'Valid lat and lng query parameters are required.',
      });
    }

    // MongoDB 2dsphere geo query
    const docs = await PropertyMedia.find({
      geoLocation: {
        $nearSphere: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: maxKm * 1000,
        },
      },
    }).limit(15);

    const data = docs.map((d) => ({
      ...serializeProperty(d),
      distanceFromSearchKm: Number(
        haversineKm(lat, lng, d.latitude, d.longitude).toFixed(2)
      ),
    }));

    return res.status(200).json({
      success: true,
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

    return res.status(200).json({
      success: true,
      ...nearby,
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

    return res.status(200).json({
      success: true,
      propertyId: prop.id,
      ...nearby,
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

    // 2. Fallback to Cloudflare Llama 3.1 text analysis if configured & within quota
    if (!aiInsights && env.cloudflareAccountId && env.cloudflareApiToken) {
      try {
        const cfResp = await fetch(
          `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
            env.cloudflareAccountId
          )}/ai/run/@cf/meta/llama-3.1-8b-instruct`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${env.cloudflareApiToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messages: [{ role: 'user', content: analysisPrompt }],
              max_tokens: 280,
            }),
          }
        );
        if (cfResp.ok) {
          const cfJson = await cfResp.json();
          const rawText = cfJson?.result?.response || '';
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (parsed?.demandOutlook && Array.isArray(parsed?.drivers)) {
              aiInsights = parsed;
              source = 'cloudflare-llama-3.1';
            }
          }
        }
      } catch {
        // fall through cleanly to data-backed estimate
      }
    }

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
