import fs from 'fs';
import path from 'path';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';
import PropertyMedia from '../models/PropertyMedia.js';
import { env } from '../config/env.js';

const require = createRequire(import.meta.url);
const RealProperty = require('../../Models/Property.js');

const escapeRegex = (val) => String(val).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function authorizeAndResolveMediaDoc(req, id) {
  if (mongoose.isValidObjectId(id)) {
    const realProp = await RealProperty.findById(id);
    if (!realProp) {
      return { status: 404, message: 'Property not found.' };
    }
    const isOwner = req.user && String(realProp.ownerId) === String(req.user._id);
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return { status: 403, message: 'Only the property owner or an administrator can modify property media.' };
    }
    let doc = await PropertyMedia.findOne({ propertyId: String(realProp._id) });
    if (!doc) {
      const lat = realProp.location?.lat ?? 13.0827;
      const lng = realProp.location?.lng ?? 80.2707;
      doc = await PropertyMedia.create({
        propertyId: String(realProp._id),
        name: realProp.title,
        district: realProp.city,
        area: realProp.area,
        locationLabel: `${realProp.area}, ${realProp.city}`,
        listingType: realProp.listingType,
        type: realProp.propertyType,
        bedrooms: realProp.bedrooms,
        bathrooms: realProp.bathrooms,
        photos: realProp.images || [],
        latitude: lat,
        longitude: lng,
        geoLocation: { type: 'Point', coordinates: [lng, lat] },
      });
    }
    return { doc, realProp };
  }

  const doc = await PropertyMedia.findOne({ propertyId: id });
  if (!doc) {
    return { status: 404, message: 'Property not found.' };
  }
  return { doc, realProp: null };
}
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
      filter.area = new RegExp(escapeRegex(req.query.area), 'i');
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
    const filter = {};
    if (req.query.district && req.query.district !== 'All') {
      filter.district = new RegExp(`^${escapeRegex(req.query.district)}$`, 'i');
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
    const district = req.query.district ? String(req.query.district).trim() : 'Dindigul';
    const listingType = String(req.query.listingType || 'all').toLowerCase();
    const category = String(req.query.category || 'railway_station');
    const maxDistanceKm = req.query.maxDistanceKm
      ? Number(req.query.maxDistanceKm)
      : null;

    const filter = {};
    if (district && district.toLowerCase() !== 'all') {
      filter.district = new RegExp(`^${escapeRegex(district)}$`, 'i');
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
    const resolved = await authorizeAndResolveMediaDoc(req, req.params.id);
    if (resolved.status) {
      return res.status(resolved.status).json({ success: false, message: resolved.message });
    }
    const { doc, realProp } = resolved;
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a 360-degree panorama image file.',
      });
    }

    const roomName = (req.body.roomName || '').trim() || 'Room 360°';
    const imageUrl = `/uploads/member3/${req.file.filename}`;
    doc.panoramas.push({
      roomName,
      imageUrl,
    });
    await doc.save();

    if (realProp) {
      realProp.virtualTour = realProp.virtualTour || {};
      realProp.virtualTour.enabled = true;
      realProp.virtualTour.panoramas = realProp.virtualTour.panoramas || [];
      realProp.virtualTour.panoramas.push({
        imageUrl,
        originalFileName: req.file.originalname || '',
        roomName,
        isPrimary: realProp.virtualTour.panoramas.length === 0,
      });
      await realProp.save();
    }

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
    const resolved = await authorizeAndResolveMediaDoc(req, req.params.id);
    if (resolved.status) {
      return res.status(resolved.status).json({ success: false, message: resolved.message });
    }
    const { doc, realProp } = resolved;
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
    const modelUrl = `/uploads/member3/${req.file.filename}`;

    doc.models3d.push({
      title,
      modelUrl,
      format,
    });
    await doc.save();

    if (realProp) {
      realProp.virtualTour = realProp.virtualTour || {};
      realProp.virtualTour.enabled = true;
      realProp.virtualTour.models3d = realProp.virtualTour.models3d || [];
      realProp.virtualTour.models3d.push({
        modelUrl,
        originalFileName: req.file.originalname || '',
        format: format.toUpperCase(),
        modelName: title,
        isPrimary: realProp.virtualTour.models3d.length === 0,
      });
      await realProp.save();
    }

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
    const resolved = await authorizeAndResolveMediaDoc(req, id);
    if (resolved.status) {
      return res.status(resolved.status).json({ success: false, message: resolved.message });
    }
    const { doc, realProp } = resolved;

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

    if (realProp && removedUrl) {
      if (Array.isArray(realProp.virtualTour?.panoramas)) {
        realProp.virtualTour.panoramas = realProp.virtualTour.panoramas.filter(
          (p) => p.imageUrl !== removedUrl
        );
      }
      if (Array.isArray(realProp.virtualTour?.models3d)) {
        realProp.virtualTour.models3d = realProp.virtualTour.models3d.filter(
          (m) => m.modelUrl !== removedUrl
        );
      }
      await realProp.save();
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
        ? { district: new RegExp(`^${escapeRegex(district)}$`, 'i') }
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
