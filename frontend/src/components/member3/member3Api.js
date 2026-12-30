const API_BASE = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.replace(/\/$/, '')
  : '';

export function resolveM3Url(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  return `${API_BASE}${url}`;
}

async function m3Request(path, options = {}) {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('nestview_token') : null;
  const headers = { ...(options.headers || {}) };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...options,
    headers,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }
  return data;
}

export const member3Api = {
  getDistricts: () => m3Request('/api/districts'),

  getMapProperties: (district = 'All', listingType = 'all') =>
    m3Request(
      `/api/properties/map?district=${encodeURIComponent(
        district
      )}&listingType=${encodeURIComponent(listingType)}`
    ),

  searchLocations: (query, listingType = 'all') =>
    m3Request(
      `/api/location/search?q=${encodeURIComponent(query)}&listingType=${encodeURIComponent(
        listingType
      )}`
    ),

  getNearbyByCoords: (lat, lng, category = 'bus_stop', radiusKm = 5, label = '') => {
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      category,
      radiusKm: String(radiusKm),
      label,
    });
    return m3Request(`/api/location/nearby?${params.toString()}`);
  },

  getPropertiesWithDistance: ({
    district = 'Dindigul',
    area = '',
    listingType = 'all',
    bhk = '',
    areaRange = '',
    budget = '',
    category = 'railway_station',
    maxDistanceKm = '',
  } = {}) => {
    const params = new URLSearchParams({ district, listingType, category });
    if (area) params.set('area', area);
    if (bhk) params.set('bhk', String(bhk));
    if (areaRange) params.set('areaRange', String(areaRange));
    if (budget) params.set('budget', String(budget));
    if (maxDistanceKm) params.set('maxDistanceKm', String(maxDistanceKm));
    return m3Request(`/api/member3/properties?${params.toString()}`);
  },

  getPropertyLocation: (propertyId) =>
    m3Request(`/api/properties/${encodeURIComponent(propertyId)}/location`),

  uploadPanorama: (propertyId, formData) =>
    m3Request(`/api/properties/${encodeURIComponent(propertyId)}/media/360`, {
      method: 'POST',
      body: formData,
    }),

  upload3dModel: (propertyId, formData) =>
    m3Request(`/api/properties/${encodeURIComponent(propertyId)}/media/3d`, {
      method: 'POST',
      body: formData,
    }),

  deleteMedia: (propertyId, mediaId) =>
    m3Request(
      `/api/properties/${encodeURIComponent(propertyId)}/media/${encodeURIComponent(
        mediaId
      )}`,
      { method: 'DELETE' }
    ),

  reverseGeocode: (lat, lng) =>
    m3Request(
      `/api/location/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
    ),

  ipLocate: () => m3Request('/api/location/ip-locate'),

  searchNearbyPropertiesByCoords: (lat, lng, maxDistanceKm = 35, listingType = 'all') =>
    m3Request(
      `/api/properties/nearby-search?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(
        lng
      )}&maxDistanceKm=${encodeURIComponent(maxDistanceKm)}&listingType=${encodeURIComponent(
        listingType
      )}`
    ),

  getMarketAnalysis: ({
    district = 'Dindigul',
    area = '',
    intent = 'both',
    bedrooms = 3,
    sqft = 1500,
    lat = null,
    lng = null,
  } = {}) => {
    const params = new URLSearchParams({
      district,
      area,
      intent,
      bedrooms: String(bedrooms),
      sqft: String(sqft),
    });
    if (lat !== null && lng !== null) {
      params.set('lat', String(lat));
      params.set('lng', String(lng));
    }
    return m3Request(`/api/location/market-analysis?${params.toString()}`);
  },
};
