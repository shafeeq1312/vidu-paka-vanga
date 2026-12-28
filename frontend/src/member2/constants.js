export const PROPERTY_TYPES = [
  { value: 'apartment', label: 'Apartment' },
  { value: 'house', label: 'House' },
  { value: 'villa', label: 'Villa' },
  { value: 'studio', label: 'Studio' },
  { value: 'townhouse', label: 'Townhouse' },
  { value: 'other', label: 'Other' },
];

export const FURNISHING_OPTIONS = [
  { value: 'furnished', label: 'Furnished' },
  { value: 'semi-furnished', label: 'Semi-furnished' },
  { value: 'unfurnished', label: 'Unfurnished' },
];

export const AMENITIES_LIST = [
  'Parking',
  'Lift',
  'Water Supply',
  'Security',
  'Power Backup',
  'Balcony',
  'Garden',
  'Gym',
  'Clubhouse',
  'WiFi Ready',
  'AC',
];

export const REPORT_REASONS = [
  { value: 'fake_listing', label: 'Fake or non-existent listing' },
  { value: 'misleading_info', label: 'Misleading price or details' },
  { value: 'duplicate', label: 'Duplicate listing' },
  { value: 'scam_or_spam', label: 'Suspicious / scam activity' },
  { value: 'unavailable', label: 'Already sold or rented' },
  { value: 'other', label: 'Other issue' },
];

// Options for structured 3D / 360-degree capture-ready listing inputs
export const CAPTURE_MODES = [
  { value: 'none', label: 'Standard photos only' },
  { value: 'panorama_360', label: '360° panorama tour' },
  { value: 'model_3d', label: 'Full 3D model walkthrough' },
  { value: 'both', label: 'Both 360° & 3D model' },
];

export const CAPTURE_READINESS = [
  { value: 'not_started', label: 'Not started' },
  { value: 'needs_capture', label: 'Needs capture' },
  { value: 'ready_for_conversion', label: 'Ready for conversion' },
  { value: 'published', label: 'Published' },
];

export const CAPTURE_DEVICES = [
  { value: '', label: 'Select device (optional)' },
  { value: 'smartphone', label: 'Smartphone (wide/panorama)' },
  { value: '360_camera', label: 'Dedicated 360° camera' },
  { value: 'dslr_fisheye', label: 'DSLR with fisheye lens' },
  { value: 'lidar_scanner', label: 'LiDAR / depth scanner' },
  { value: 'blender_cad', label: 'CAD / Blender floor model' },
];

export const LIGHTING_CONDITIONS = [
  { value: '', label: 'Select lighting (optional)' },
  { value: 'natural_daylight', label: 'Natural daylight' },
  { value: 'warm_indoor', label: 'Warm indoor lamps' },
  { value: 'mixed', label: 'Mixed daylight & indoor' },
  { value: 'studio_even', label: 'Even / overcast lighting' },
];

export const IMAGE_FORMATS = [
  { value: '', label: 'Select source format' },
  { value: '2:1_equirectangular', label: '2:1 equirectangular JPEG/PNG' },
  { value: 'cubemap', label: 'Cubemap faces (6 sides)' },
  { value: 'standard_photo', label: 'Overlapping standard photos' },
];

export const OUTPUT_FORMATS = [
  { value: '', label: 'Select target output' },
  { value: 'glb', label: 'GLB (binary 3D scene)' },
  { value: 'gltf', label: 'glTF + textures' },
  { value: 'usd', label: 'USDZ / Apple Quick Look' },
  { value: 'equirectangular_jpg', label: 'Equirectangular 360° JPG' },
  { value: 'threejs_scene', label: 'Three.js JSON scene' },
];

export const ROOM_TYPES = [
  { value: 'living_room', label: 'Living room' },
  { value: 'bedroom', label: 'Bedroom' },
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'bathroom', label: 'Bathroom' },
  { value: 'dining', label: 'Dining room' },
  { value: 'balcony', label: 'Balcony / terrace' },
  { value: 'study', label: 'Study / office' },
  { value: 'hallway', label: 'Hallway / foyer' },
  { value: 'exterior', label: 'Exterior / facade' },
  { value: 'other', label: 'Other' },
];

export function formatPrice(price, listingType) {
  const value = Number(price || 0);
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
  return listingType === 'rent' ? `${formatted}/mo` : formatted;
}

export const PLACEHOLDER_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560">
      <rect width="800" height="560" fill="#e4ddd0"/>
      <polygon points="210,285 400,150 590,285" fill="#472913"/>
      <rect x="245" y="280" width="310" height="160" fill="#efeae0"/>
      <rect x="372" y="340" width="56" height="100" fill="#4c5718"/>
      <rect x="280" y="310" width="58" height="54" fill="#c79a3e"/>
      <rect x="462" y="310" width="58" height="54" fill="#c79a3e"/>
      <text x="400" y="495" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#472913">No photo uploaded</text>
    </svg>`
  );
