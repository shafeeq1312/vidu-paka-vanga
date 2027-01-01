import {
  TAMIL_NADU_DISTRICTS,
  TAMIL_NADU_PROPERTIES,
} from './tamilNaduData.js';
import { EXTRA_LOCAL_AREAS } from './extraAreasData.js';

export const NEARBY_CATEGORIES = {
  bus_stop: {
    label: 'Bus Stands & Stops',
    searchTerm: 'bus stand',
    nominatimTags: ['[bus_station]', '[bus_stop]'],
    osmQuery: '["highway"="bus_stop"]',
    altQuery: '["amenity"="bus_station"]',
  },
  railway_station: {
    label: 'Railway & Metro Stations',
    searchTerm: 'railway station',
    nominatimTags: ['[railway=station]'],
    osmQuery: '["railway"="station"]',
    altQuery: '["station"="subway"]',
  },
  school: {
    label: 'Schools',
    searchTerm: 'school',
    nominatimTags: ['[school]'],
    osmQuery: '["amenity"="school"]',
  },
  college: {
    label: 'Colleges & Universities',
    searchTerm: 'college',
    nominatimTags: ['[college]', '[university]'],
    osmQuery: '["amenity"~"college|university"]',
  },
  hospital: {
    label: 'Hospitals & Clinics',
    searchTerm: 'hospital',
    nominatimTags: ['[hospital]', '[clinic]'],
    osmQuery: '["amenity"~"hospital|clinic"]',
  },
  supermarket: {
    label: 'Supermarkets & Malls',
    searchTerm: 'supermarket',
    nominatimTags: ['[supermarket]', '[mall]'],
    osmQuery: '["shop"~"supermarket|mall|department_store"]',
  },
  bank: {
    label: 'Banks & ATMs',
    searchTerm: 'bank',
    nominatimTags: ['[bank]'],
    osmQuery: '["amenity"~"bank|atm"]',
  },
  restaurant: {
    label: 'Restaurants & Cafes',
    searchTerm: 'restaurant',
    nominatimTags: ['[restaurant]'],
    osmQuery: '["amenity"~"restaurant|cafe"]',
  },
  park: {
    label: 'Parks & Green Spaces',
    searchTerm: 'park',
    nominatimTags: ['[park]'],
    osmQuery: '["leisure"="park"]',
  },
  fuel: {
    label: 'Petrol Stations',
    searchTerm: 'petrol pump',
    nominatimTags: ['[fuel]'],
    osmQuery: '["amenity"="fuel"]',
  },
};

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function buildDirectionsUrl(fromLat, fromLng, toLat, toLng) {
  return `https://www.google.com/maps/dir/?api=1&origin=${fromLat},${fromLng}&destination=${toLat},${toLng}`;
}

const FALLBACK_OFFSETS = {
  bus_stop: [
    { suffix: 'Central Bus Stand', dLat: 0.0042, dLng: 0.0031 },
    { suffix: 'New Bus Terminus', dLat: -0.0068, dLng: 0.0054 },
  ],
  railway_station: [
    { suffix: 'Junction Railway Station', dLat: 0.011, dLng: -0.009 },
    { suffix: 'Town Station', dLat: -0.016, dLng: 0.013 },
  ],
  school: [
    { suffix: 'Matriculation Higher Sec. School', dLat: 0.006, dLng: -0.004 },
    { suffix: 'Arts & Science College', dLat: -0.011, dLng: 0.008 },
  ],
  hospital: [
    { suffix: 'Multi-Specialty Hospital', dLat: 0.008, dLng: 0.005 },
    { suffix: 'Government Medical Center', dLat: -0.012, dLng: -0.007 },
  ],
  supermarket: [
    { suffix: 'FreshMart Supermarket', dLat: 0.005, dLng: -0.003 },
    { suffix: 'City Shopping Plaza', dLat: -0.009, dLng: 0.01 },
  ],
  park: [
    { suffix: 'Corporation Park', dLat: 0.0035, dLng: -0.0042 },
    { suffix: 'Lakeview Walking Park', dLat: -0.0085, dLng: 0.0075 },
  ],
  bank: [
    { suffix: 'State Bank & ATM', dLat: 0.0031, dLng: 0.0028 },
    { suffix: 'HDFC Bank Branch', dLat: -0.0052, dLng: -0.0039 },
  ],
  restaurant: [
    { suffix: 'Annapoorna Family Restaurant', dLat: 0.0044, dLng: -0.0022 },
    { suffix: 'Bistro & Coffee House', dLat: -0.0061, dLng: 0.0048 },
  ],
  fuel: [
    { suffix: 'IndianOil Petrol Bunk', dLat: 0.0058, dLng: 0.0041 },
    { suffix: 'Bharat Petroleum Station', dLat: -0.0074, dLng: -0.0055 },
  ],
};

let overpassCooldownUntil = 0;

async function queryOverpassNearby(lat, lng, category, radiusMeters = 5000) {
  if (Date.now() < overpassCooldownUntil) return [];
  const cfg = NEARBY_CATEGORIES[category] || NEARBY_CATEGORIES.bus_stop;
  const query = `
    [out:json][timeout:6];
    (
      node${cfg.osmQuery}(around:${radiusMeters},${lat},${lng});
      way${cfg.osmQuery}(around:${radiusMeters},${lat},${lng});
      ${cfg.altQuery ? `node${cfg.altQuery}(around:${radiusMeters},${lat},${lng});` : ''}
    );
    out center 10;
  `;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);

  try {
    const resp = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    if (!resp.ok) {
      overpassCooldownUntil = Date.now() + 5 * 60 * 1000;
      throw new Error(`Overpass status ${resp.status}`);
    }
    const data = await resp.json();
    const elements = (data?.elements || [])
      .map((el) => {
        const pLat = el.lat ?? el.center?.lat;
        const pLng = el.lon ?? el.center?.lon;
        const name = el.tags?.name || el.tags?.operator || cfg.label.replace(/s$/, '');
        if (typeof pLat !== 'number' || typeof pLng !== 'number') return null;
        return {
          id: String(el.id),
          name,
          category,
          latitude: pLat,
          longitude: pLng,
        };
      })
      .filter(Boolean);

    const seen = new Set();
    return elements
      .filter((item) => {
        const key = item.name.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 6);
  } finally {
    clearTimeout(timer);
  }
}

async function estimateDrivingDistance(fromLat, fromLng, toLat, toLng) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=false`;
    const resp = await fetch(url, { signal: controller.signal });
    if (!resp.ok) return null;
    const data = await resp.json();
    const route = data?.routes?.[0];
    if (!route) return null;
    return {
      distanceKm: Number((route.distance / 1000).toFixed(2)),
      durationMin: Math.max(1, Math.round(route.duration / 60)),
      distanceType: 'estimated driving distance',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function reverseGeocodeCoords(lat, lng) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&zoom=14&addressdetails=1`;
    const resp = await fetch(url, {
      headers: {
        'User-Agent': 'Estate360AI-StudentProject/1.0',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const addr = data?.address || {};
    const rawDistrict =
      addr.state_district || addr.county || addr.city || 'Dindigul';
    const cleanDistrict = rawDistrict.replace(/\s+District$/i, '').trim();
    const matchedDistrict =
      TAMIL_NADU_DISTRICTS.find(
        (d) => d.name.toLowerCase() === cleanDistrict.toLowerCase()
      )?.name || cleanDistrict;
    const locality =
      addr.suburb ||
      addr.neighbourhood ||
      addr.town ||
      addr.village ||
      addr.city_district ||
      addr.city ||
      '';

    return {
      latitude: Number(lat),
      longitude: Number(lng),
      district: matchedDistrict,
      locality,
      displayName: data?.display_name || `${locality}, ${matchedDistrict}`,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}


export async function searchLocations(query, listingType = 'all') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return { places: [], properties: [] };

  const typeFilter = (p) =>
    listingType === 'all' ? true : p.listingType === listingType;

  // 1. Direct match across all 38 Tamil Nadu districts, areas, and properties
  const matchedProps = TAMIL_NADU_PROPERTIES.filter(
    (p) =>
      typeFilter(p) &&
      (p.district.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q))
  );

  const primaryDistricts = [];
  const primaryAreas = [];
  const secondaryDistricts = [];
  const secondaryAreas = [];

  for (const d of TAMIL_NADU_DISTRICTS) {
    const distNameLower = d.name.toLowerCase();
    const distMatches = distNameLower.includes(q);
    const seen = new Set();
    const allAreas = [...d.areas, ...(EXTRA_LOCAL_AREAS[d.name] || [])];
    const uniqueAreas = [];
    for (const area of allAreas) {
      const key = area.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      uniqueAreas.push(area);
    }

    const areaHits = uniqueAreas.filter((a) => a.toLowerCase().includes(q));
    if (!distMatches && areaHits.length === 0) continue;

    const districtEntry = {
      id: `dist-${distNameLower}`,
      name: `${d.name} District`,
      displayName: `${d.name}, Tamil Nadu (${uniqueAreas.length} localities)`,
      latitude: d.lat,
      longitude: d.lng,
      district: d.name,
    };

    if (distMatches) {
      primaryDistricts.push(districtEntry);
      for (const area of uniqueAreas) {
        primaryAreas.push({
          id: `area-${distNameLower}-${area.toLowerCase().replace(/\s+/g, '-')}`,
          name: area,
          area,
          displayName: `${area}, ${d.name} District, Tamil Nadu`,
          latitude: d.lat,
          longitude: d.lng,
          district: d.name,
        });
      }
    } else {
      secondaryDistricts.push(districtEntry);
      for (const area of areaHits) {
        secondaryAreas.push({
          id: `area-${distNameLower}-${area.toLowerCase().replace(/\s+/g, '-')}`,
          name: area,
          area,
          displayName: `${area}, ${d.name} District, Tamil Nadu`,
          latitude: d.lat,
          longitude: d.lng,
          district: d.name,
        });
      }
    }
  }

  const matchedDistricts = [...primaryDistricts, ...secondaryDistricts];
  const matchedAreas = [...primaryAreas, ...secondaryAreas];

  // 2. Also query OpenStreetMap Nominatim for any specific town/street in Tamil Nadu
  let osmPlaces = [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const searchUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(
      `${query}, Tamil Nadu, India`
    )}`;
    const resp = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Estate360AI-StudentProject/1.0',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (resp.ok) {
      const items = await resp.json();
      osmPlaces = (items || []).map((item) => ({
        id: `osm-${item.place_id}`,
        name: item.display_name.split(',')[0],
        displayName: item.display_name,
        latitude: Number(item.lat),
        longitude: Number(item.lon),
      }));
    }
  } catch {
    // ignore nominatim timeout
  } finally {
    clearTimeout(timer);
  }

  // If no direct name match, find nearest Tamil Nadu properties to the first OSM hit
  let finalProps = matchedProps;
  if (finalProps.length === 0 && osmPlaces.length > 0) {
    const target = osmPlaces[0];
    finalProps = TAMIL_NADU_PROPERTIES.filter(typeFilter)
      .map((p) => ({
        ...p,
        _dist: haversineKm(target.latitude, target.longitude, p.latitude, p.longitude),
      }))
      .sort((a, b) => a._dist - b._dist)
      .slice(0, 6);
  }

  return {
    places: [
      ...primaryDistricts,
      ...primaryAreas,
      ...secondaryDistricts,
      ...secondaryAreas,
      ...osmPlaces,
    ].slice(0, 48),
    properties: finalProps.slice(0, 40),
  };
}

let lastNominatimRequestAt = 0;

async function waitForNominatimSlot() {
  const now = Date.now();
  const waitMs = 1050 - (now - lastNominatimRequestAt);
  if (waitMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  lastNominatimRequestAt = Date.now();
}

async function queryNominatimNearby(lat, lng, category, cityLabel = '', radiusMeters = 10000) {
  const cfg = NEARBY_CATEGORIES[category] || NEARBY_CATEGORIES.bus_stop;
  const delta = Math.max(0.09, radiusMeters / 111000);
  const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
  const tagQueries = Array.isArray(cfg.nominatimTags) ? cfg.nominatimTags : [];
  const textQueries = cityLabel
    ? [`${cfg.searchTerm}, ${cityLabel}, Tamil Nadu`]
    : [cfg.searchTerm];
  const queries = [...tagQueries, ...textQueries];

  for (const q of queries) {
    await waitForNominatimSlot();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=8&bounded=1&viewbox=${encodeURIComponent(
        viewbox
      )}&q=${encodeURIComponent(q)}`;
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'Estate360AI-StudentProject/1.0',
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      if (!resp.ok) continue;
      const items = await resp.json();
      const seen = new Set();
      const parsed = (items || [])
        .map((el) => {
          const pLat = Number(el.lat);
          const pLng = Number(el.lon);
          const name = (el.display_name || '').split(',')[0].trim();
          if (!name || !Number.isFinite(pLat) || !Number.isFinite(pLng)) return null;
          const key = name.toLowerCase();
          if (seen.has(key)) return null;
          seen.add(key);
          return {
            id: `nom-${el.place_id}`,
            name,
            category,
            latitude: pLat,
            longitude: pLng,
            _straight: haversineKm(lat, lng, pLat, pLng),
          };
        })
        .filter(Boolean)
        .sort((a, b) => a._straight - b._straight)
        .slice(0, 6);
      if (parsed.length > 0) return parsed;
    } catch {
      // try next query
    } finally {
      clearTimeout(timer);
    }
  }
  return [];
}

export async function findNearbyPlaces(
  property,
  category = 'bus_stop',
  { skipLive = false, skipOverpass = false, radiusMeters = 5000, liveOnly = false } = {}
) {
  const safeCat = NEARBY_CATEGORIES[category] ? category : 'bus_stop';
  let places = [];
  let source = 'openstreetmap';

  if (!skipLive) {
    if (!skipOverpass) {
      try {
        places = await queryOverpassNearby(
          property.latitude,
          property.longitude,
          safeCat,
          radiusMeters
        );
      } catch {
        overpassCooldownUntil = Date.now() + 5 * 60 * 1000;
        places = [];
      }
    }

    // If Overpass is rate-limited/unavailable, use live OpenStreetMap Nominatim!
    if (places.length === 0) {
      const cityLabel =
        property.district || (property.location || '').split(',')[0].trim();
      places = await queryNominatimNearby(
        property.latitude,
        property.longitude,
        safeCat,
        cityLabel,
        Math.max(radiusMeters, 10000)
      );
    }
  }

  if (places.length === 0 && liveOnly) {
    return {
      category: safeCat,
      categoryLabel: NEARBY_CATEGORIES[safeCat].label,
      source: 'none',
      places: [],
    };
  }

  if (places.length === 0) {
    source = 'estimated-fallback';
    const cityLabel =
      property.district || (property.location || 'City').split(',')[0].trim();
    const offsets = FALLBACK_OFFSETS[safeCat] || FALLBACK_OFFSETS.bus_stop;
    places = offsets.map((o, idx) => ({
      id: `fallback-${safeCat}-${idx}`,
      name: `${cityLabel} ${o.suffix}`,
      category: safeCat,
      latitude: Number((property.latitude + o.dLat).toFixed(5)),
      longitude: Number((property.longitude + o.dLng).toFixed(5)),
    }));
  }

  const enriched = await Promise.all(
    places.slice(0, 6).map(async (place) => {
      const straightKm = Number(
        haversineKm(
          property.latitude,
          property.longitude,
          place.latitude,
          place.longitude
        ).toFixed(2)
      );

      const driving =
        source === 'openstreetmap'
          ? await estimateDrivingDistance(
              property.latitude,
              property.longitude,
              place.latitude,
              place.longitude
            )
          : null;

      return {
        ...place,
        distanceKm: driving ? driving.distanceKm : straightKm,
        durationMin: driving ? driving.durationMin : null,
        distanceType: driving
          ? 'estimated driving distance'
          : 'straight-line distance',
        straightLineKm: straightKm,
        directionsUrl: buildDirectionsUrl(
          property.latitude,
          property.longitude,
          place.latitude,
          place.longitude
        ),
      };
    })
  );

  enriched.sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    category: safeCat,
    categoryLabel: NEARBY_CATEGORIES[safeCat].label,
    source,
    places: enriched,
  };
}
