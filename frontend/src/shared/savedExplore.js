const STORAGE_PREFIX = 'nestview_saved_explore_';
const EVENT_NAME = 'nestview:saved-changed';

export function isMongoObjectId(id) {
  return typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);
}

export function getSavedExploreKey(userId) {
  return `${STORAGE_PREFIX}${userId || 'guest'}`;
}

export function normalizeExploreProperty(prop) {
  if (!prop) return null;
  const id = String(prop.id || prop._id || '');
  if (!id) return null;
  return {
    id,
    name: prop.name || prop.title || 'Property',
    location:
      prop.location ||
      [prop.district, 'Tamil Nadu'].filter(Boolean).join(', ') ||
      'Tamil Nadu',
    district: prop.district || '',
    priceLabel: prop.priceLabel || '',
    listingType: prop.listingType || 'sale',
    type: prop.type || '',
    bedrooms: prop.bedrooms ?? null,
    bathrooms: prop.bathrooms ?? null,
    areaSqft: prop.areaSqft ?? null,
    image: prop.photos?.[0] || prop.image || prop.media?.[0]?.url || '',
    photos: Array.isArray(prop.photos) && prop.photos.length > 0
      ? prop.photos.slice(0, 3)
      : prop.image
      ? [prop.image]
      : [],
    savedAt: new Date().toISOString(),
  };
}

export function getSavedExploreProperties(userId) {
  try {
    const raw = localStorage.getItem(getSavedExploreKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isExplorePropertySaved(id, userId) {
  const target = String(id || '');
  if (!target) return false;
  return getSavedExploreProperties(userId).some((item) => String(item.id) === target);
}

function saveList(list, userId) {
  try {
    localStorage.setItem(getSavedExploreKey(userId), JSON.stringify(list));
  } catch {
    // Ignore storage quota errors cleanly
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { userId, count: list.length } }));
}

export function toggleSavedExploreProperty(prop, userId) {
  const normalized = normalizeExploreProperty(prop);
  if (!normalized) return { saved: false, list: getSavedExploreProperties(userId) };

  const current = getSavedExploreProperties(userId);
  const exists = current.some((item) => String(item.id) === normalized.id);
  const next = exists
    ? current.filter((item) => String(item.id) !== normalized.id)
    : [normalized, ...current];

  saveList(next, userId);
  return { saved: !exists, list: next };
}

export function removeSavedExploreProperty(id, userId) {
  const target = String(id || '');
  const current = getSavedExploreProperties(userId);
  const next = current.filter((item) => String(item.id) !== target);
  saveList(next, userId);
  return next;
}

export function subscribeSavedExplore(callback) {
  const handler = () => callback();
  window.addEventListener(EVENT_NAME, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
    window.removeEventListener('storage', handler);
  };
}
