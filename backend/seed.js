require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./Config/db');
const User = require('./Models/User');
const Property = require('./Models/Property');
const Notification = require('./Models/Notification');
const Report = require('./Models/Report');

const sampleProperties = (owner1, owner2) => [
  {
    ownerId: owner1._id,
    title: 'Sunlit 2 BHK Apartment near Metro',
    description:
      'Well-ventilated corner apartment on the fourth floor with quiet balcony light, modular kitchen, covered parking, and dependable water supply. Measured floor-by-floor and ready for a 360-degree panorama walkthrough.',
    listingType: 'rent',
    propertyType: 'apartment',
    price: 22000,
    bedrooms: 2,
    bathrooms: 2,
    builtUpArea: 1180,
    areaUnit: 'sqft',
    furnishing: 'semi-furnished',
    amenities: ['Parking', 'Lift', 'Security', 'Water Supply', 'Power Backup', 'Balcony'],
    address: '14 Greenview Residency, 2nd Cross',
    city: 'Bengaluru',
    area: 'Indiranagar',
    location: { lat: 12.9784, lng: 77.6408 },
    images: ['/images/arch-1081.jpg', '/images/arch-954.jpg'],
    status: 'approved',
    virtualTour: {
      enabled: true,
      virtualTourTitle: 'Sunlit 2 BHK Interactive 3D & 360° Tour',
      virtualTourDescription: 'Walk through the living hall, kitchen, master suite, and balcony.',
      captureMode: 'both',
      captureReadiness: 'ready_for_conversion',
      floorCount: 1,
      ceilingHeightFt: 10.5,
      compassHeadingDeg: 90,
      captureDevice: '360_camera',
      lightingCondition: 'natural_daylight',
      imageFormat: '2:1_equirectangular',
      focalLengthMm: 14,
      overlapPercent: 75,
      referenceScaleMeters: 2.1,
      preferredOutputFormat: 'glb',
      captureNotes: 'Morning east light avoids harsh shadows near the balcony sliding door. Keep tripod level at 1.5m.',
      panoramas: [
        {
          panoramaId: 'seed-pano-1-living',
          imageUrl: '/images/arch-1081.jpg',
          originalFileName: 'arch-1081.jpg',
          format: 'jpg',
          roomName: 'Living Room 360°',
          roomDescription: 'Corner daylight view of living & balcony access.',
          isPrimary: true,
          displayOrder: 0,
        },
        {
          panoramaId: 'seed-pano-1-suite',
          imageUrl: '/images/arch-954.jpg',
          originalFileName: 'arch-954.jpg',
          format: 'jpg',
          roomName: 'Master Bedroom 360°',
          roomDescription: 'Quiet suite with cross-ventilation windows.',
          isPrimary: false,
          displayOrder: 1,
        },
      ],
      rooms: [
        {
          name: 'Living Room',
          roomType: 'living_room',
          floorLevel: 0,
          lengthFt: 18,
          widthFt: 14,
          heightFt: 10.5,
          entryAngleDeg: 0,
          connectedRooms: ['Kitchen', 'Hallway', 'Balcony'],
          captureNotes: 'Shoot from center and one balcony corner.',
        },
        {
          name: 'Master Bedroom',
          roomType: 'bedroom',
          floorLevel: 0,
          lengthFt: 14,
          widthFt: 12,
          heightFt: 10.5,
          entryAngleDeg: 180,
          connectedRooms: ['Hallway', 'Attached Bath'],
          captureNotes: 'Open curtains evenly before capture.',
        },
        {
          name: 'Kitchen',
          roomType: 'kitchen',
          floorLevel: 0,
          lengthFt: 11,
          widthFt: 9,
          heightFt: 10,
          entryAngleDeg: 90,
          connectedRooms: ['Living Room'],
          captureNotes: 'Turn on under-cabinet light to reduce shadow bands.',
        },
      ],
    },
  },
  {
    ownerId: owner1._id,
    title: 'Contemporary 3 BHK Courtyard Villa',
    description:
      'Spacious duplex villa with private garden, wide terrace, warm timber bedroom floors, and shaded two-car parking inside a quiet lane.',
    listingType: 'sale',
    propertyType: 'villa',
    price: 14500000,
    bedrooms: 3,
    bathrooms: 3,
    builtUpArea: 2450,
    areaUnit: 'sqft',
    furnishing: 'furnished',
    amenities: ['Parking', 'Security', 'Water Supply', 'Garden', 'Power Backup', 'Clubhouse'],
    address: 'Plot 28, Palm Meadows Lane',
    city: 'Bengaluru',
    area: 'Whitefield',
    location: { lat: 12.9698, lng: 77.7499 },
    images: ['/images/arch-954.jpg', '/images/arch-887.jpg'],
    status: 'approved',
    virtualTour: {
      enabled: true,
      virtualTourTitle: 'Courtyard Villa 3D Duplex Tour',
      virtualTourDescription: 'Explore both floors, open staircase atrium, and landscaped garden.',
      captureMode: 'both',
      captureReadiness: 'ready_for_conversion',
      floorCount: 2,
      ceilingHeightFt: 11,
      compassHeadingDeg: 180,
      captureDevice: 'lidar_scanner',
      lightingCondition: 'natural_daylight',
      imageFormat: 'standard_photo',
      focalLengthMm: 24,
      overlapPercent: 80,
      referenceScaleMeters: 2.4,
      preferredOutputFormat: 'gltf',
      captureNotes: 'Include staircase transition between ground and first floor so both levels align cleanly.',
      panoramas: [
        {
          panoramaId: 'seed-pano-2-courtyard',
          imageUrl: '/images/arch-954.jpg',
          originalFileName: 'arch-954.jpg',
          format: 'jpg',
          roomName: 'Courtyard Living 360°',
          roomDescription: 'Open villa hall and landscaped garden terrace.',
          isPrimary: true,
          displayOrder: 0,
        },
      ],
      rooms: [
        {
          name: 'Double-Height Foyer',
          roomType: 'hallway',
          floorLevel: 0,
          lengthFt: 16,
          widthFt: 12,
          heightFt: 18,
          entryAngleDeg: 0,
          connectedRooms: ['Living Hall', 'Staircase'],
          captureNotes: 'Capture upward tilt frames for ceiling geometry.',
        },
        {
          name: 'Garden Terrace',
          roomType: 'balcony',
          floorLevel: 1,
          lengthFt: 20,
          widthFt: 10,
          heightFt: 10,
          entryAngleDeg: 270,
          connectedRooms: ['Upper Lounge'],
          captureNotes: 'Best captured overcast to keep stone walls balanced.',
        },
      ],
    },
  },
  {
    ownerId: owner2._id,
    title: 'Compact Furnished Studio near IT Park',
    description:
      'Clean, move-in-ready studio apartment with study desk, AC, wardrobe, kitchenette, and fiber broadband setup within walking distance of bus stops.',
    listingType: 'rent',
    propertyType: 'studio',
    price: 13500,
    bedrooms: 1,
    bathrooms: 1,
    builtUpArea: 480,
    areaUnit: 'sqft',
    furnishing: 'furnished',
    amenities: ['Lift', 'Security', 'Water Supply', 'WiFi Ready', 'AC'],
    address: '5B Oakwood Suites, Main Road',
    city: 'Chennai',
    area: 'OMR Thoraipakkam',
    location: { lat: 12.9395, lng: 80.2367 },
    images: ['/images/arch-887.jpg'],
    status: 'approved',
    virtualTour: {
      enabled: true,
      virtualTourTitle: 'Furnished Studio 3D & Panorama Tour',
      virtualTourDescription: 'Full studio layout with study nook and kitchenette.',
      captureMode: 'both',
      captureReadiness: 'ready_for_conversion',
      floorCount: 1,
      ceilingHeightFt: 9.5,
      compassHeadingDeg: 45,
      captureDevice: 'smartphone',
      lightingCondition: 'mixed',
      imageFormat: '2:1_equirectangular',
      overlapPercent: 70,
      referenceScaleMeters: 1.9,
      preferredOutputFormat: 'equirectangular_jpg',
      captureNotes: 'Single center panorama covers main studio; second node recommended for kitchenette.',
      panoramas: [
        {
          panoramaId: 'seed-pano-3-studio',
          imageUrl: '/images/arch-887.jpg',
          originalFileName: 'arch-887.jpg',
          format: 'jpg',
          roomName: 'Main Studio 360°',
          roomDescription: 'Compact studio suite with natural light.',
          isPrimary: true,
          displayOrder: 0,
        },
      ],
      rooms: [
        {
          name: 'Main Studio',
          roomType: 'bedroom',
          floorLevel: 0,
          lengthFt: 20,
          widthFt: 15,
          heightFt: 9.5,
          entryAngleDeg: 0,
          connectedRooms: ['Bath'],
          captureNotes: 'Avoid standing in front of wardrobe mirror.',
        },
      ],
    },
  },
  {
    ownerId: owner2._id,
    title: 'Classic 3 BHK Family House with Courtyard',
    description:
      'Peaceful residential house in a tree-lined neighbourhood close to schools and hospitals. Includes spacious hall, utility room, rainwater harvesting, and shaded sit-out.',
    listingType: 'sale',
    propertyType: 'house',
    price: 8900000,
    bedrooms: 3,
    bathrooms: 2,
    builtUpArea: 1850,
    areaUnit: 'sqft',
    furnishing: 'unfurnished',
    amenities: ['Parking', 'Water Supply', 'Garden', 'Balcony'],
    address: '42 Temple View Street',
    city: 'Chennai',
    area: 'Adyar',
    location: { lat: 13.0012, lng: 80.2565 },
    images: ['/images/arch-620.jpg'],
    status: 'approved',
    virtualTour: {
      enabled: true,
      virtualTourTitle: 'Classic 3 BHK House 3D Walkthrough',
      virtualTourDescription: 'Ground-level courtyard home with spacious living hall, kitchen, and three bedrooms.',
      captureMode: 'both',
      captureReadiness: 'ready_for_conversion',
      floorCount: 1,
      ceilingHeightFt: 10,
      compassHeadingDeg: 135,
      captureDevice: '360_camera',
      lightingCondition: 'natural_daylight',
      imageFormat: '2:1_equirectangular',
      preferredOutputFormat: 'glb',
      panoramas: [
        {
          panoramaId: 'seed-pano-4-hall',
          imageUrl: '/images/arch-620.jpg',
          originalFileName: 'arch-620.jpg',
          format: 'jpg',
          roomName: 'Central Courtyard & Hall',
          roomDescription: 'Tree-shaded residential home sit-out and main living room.',
          isPrimary: true,
          displayOrder: 0,
        },
      ],
      rooms: [
        {
          name: 'Living Hall',
          roomType: 'living_room',
          floorLevel: 0,
          lengthFt: 20,
          widthFt: 15,
          heightFt: 10,
          entryAngleDeg: 0,
          connectedRooms: ['Dining & Kitchen', 'Master Bedroom', 'Courtyard'],
        },
        {
          name: 'Dining & Kitchen',
          roomType: 'kitchen',
          floorLevel: 0,
          lengthFt: 14,
          widthFt: 11,
          heightFt: 10,
          entryAngleDeg: 90,
          connectedRooms: ['Living Hall'],
        },
        {
          name: 'Master Bedroom',
          roomType: 'bedroom',
          floorLevel: 0,
          lengthFt: 14,
          widthFt: 12,
          heightFt: 10,
          entryAngleDeg: 180,
          connectedRooms: ['Living Hall'],
        },
      ],
    },
  },
  {
    ownerId: owner1._id,
    title: 'Bright 2 BHK Townhouse near University',
    description:
      'Two-storey row townhouse with airy living space, crisp modern bathrooms, private terrace, and peaceful residential street access.',
    listingType: 'rent',
    propertyType: 'townhouse',
    price: 18000,
    bedrooms: 2,
    bathrooms: 2,
    builtUpArea: 1320,
    areaUnit: 'sqft',
    furnishing: 'semi-furnished',
    amenities: ['Parking', 'Water Supply', 'Balcony', 'Security'],
    address: '9 Maple Row, College Road',
    city: 'Kochi',
    area: 'Kakkanad',
    location: { lat: 10.0159, lng: 76.3419 },
    images: ['/images/arch-618.jpg'],
    status: 'approved',
    virtualTour: {
      enabled: true,
      virtualTourTitle: '2 BHK Townhouse 3D & Panorama Tour',
      virtualTourDescription: 'Two-level townhouse walkthrough covering living room and terrace.',
      captureMode: 'both',
      captureReadiness: 'ready_for_conversion',
      floorCount: 2,
      ceilingHeightFt: 10,
      compassHeadingDeg: 270,
      captureDevice: '360_camera',
      lightingCondition: 'natural_daylight',
      imageFormat: '2:1_equirectangular',
      overlapPercent: 75,
      preferredOutputFormat: 'threejs_scene',
      panoramas: [
        {
          panoramaId: 'seed-pano-5-living',
          imageUrl: '/images/arch-618.jpg',
          originalFileName: 'arch-618.jpg',
          format: 'jpg',
          roomName: 'Townhouse Living 360°',
          roomDescription: 'Airy living space with modern interior finishes.',
          isPrimary: true,
          displayOrder: 0,
        },
      ],
      rooms: [
        {
          name: 'Ground Living',
          roomType: 'living_room',
          floorLevel: 0,
          lengthFt: 17,
          widthFt: 13,
          heightFt: 10,
          entryAngleDeg: 0,
          connectedRooms: ['Kitchen', 'Upper Lounge'],
        },
        {
          name: 'Upper Lounge',
          roomType: 'bedroom',
          floorLevel: 1,
          lengthFt: 15,
          widthFt: 12,
          heightFt: 10,
          entryAngleDeg: 180,
          connectedRooms: ['Ground Living', 'Balcony'],
        },
      ],
    },
  },
  {
    ownerId: owner2._id,
    title: '4 BHK Penthouse Suite at Skycrest',
    description:
      'Top-floor penthouse with wraparound deck, dual living rooms, and quiet skyline views. Submitted for administrator review.',
    listingType: 'sale',
    propertyType: 'apartment',
    price: 21500000,
    bedrooms: 4,
    bathrooms: 4,
    builtUpArea: 3200,
    areaUnit: 'sqft',
    furnishing: 'furnished',
    amenities: ['Parking', 'Lift', 'Security', 'Power Backup', 'Gym', 'Clubhouse'],
    address: 'Tower A, Skycrest Heights',
    city: 'Hyderabad',
    area: 'Gachibowli',
    location: { lat: 17.4401, lng: 78.3489 },
    images: ['/images/arch-781.jpg'],
    status: 'pending',
    virtualTour: {
      enabled: true,
      virtualTourTitle: 'Skycrest Penthouse 3D Walkthrough',
      virtualTourDescription: 'Wraparound sky deck, dual living halls, and 4 bedrooms.',
      captureMode: 'both',
      captureReadiness: 'ready_for_conversion',
      floorCount: 1,
      ceilingHeightFt: 12,
      compassHeadingDeg: 0,
      captureDevice: 'dslr_fisheye',
      lightingCondition: 'studio_even',
      imageFormat: 'cubemap',
      focalLengthMm: 16,
      overlapPercent: 80,
      referenceScaleMeters: 2.5,
      preferredOutputFormat: 'glb',
      panoramas: [
        {
          panoramaId: 'seed-pano-6-penthouse',
          imageUrl: '/images/arch-781.jpg',
          originalFileName: 'arch-781.jpg',
          format: 'jpg',
          roomName: 'Penthouse Deck & Hall 360°',
          roomDescription: 'Skycrest top-floor panorama.',
          isPrimary: true,
          displayOrder: 0,
        },
      ],
      rooms: [
        {
          name: 'Penthouse Living',
          roomType: 'living_room',
          floorLevel: 0,
          lengthFt: 26,
          widthFt: 18,
          heightFt: 12,
          entryAngleDeg: 0,
          connectedRooms: ['Sky Deck', 'Master Suite'],
        },
        {
          name: 'Master Suite',
          roomType: 'bedroom',
          floorLevel: 0,
          lengthFt: 18,
          widthFt: 14,
          heightFt: 12,
          entryAngleDeg: 180,
          connectedRooms: ['Penthouse Living'],
        },
      ],
    },
  },
];

const run = async () => {
  await connectDB();

  console.log('Resetting sample properties with architectural photos and 3D/360 capture specs...');
  const passwordHash = await bcrypt.hash('password123', 10);

  const upsertUser = async (data) =>
    User.findOneAndUpdate(
      { email: data.email },
      { $setOnInsert: { ...data, password: passwordHash } },
      { returnDocument: 'after', upsert: true }
    );

  const admin = await upsertUser({
    name: 'Admin User',
    email: 'admin@nestview.local',
    phone: '+91 90000 00001',
    role: 'admin',
    bio: 'Platform moderator and administrator.',
  });

  const owner1 = await upsertUser({
    name: 'Ananya Rao',
    email: 'ananya@nestview.local',
    phone: '+91 98450 11223',
    role: 'owner',
    bio: 'Residential property owner in Bengaluru and Kochi.',
  });

  const owner2 = await upsertUser({
    name: 'Karthik Nair',
    email: 'karthik@nestview.local',
    phone: '+91 98400 44556',
    role: 'owner',
    bio: 'Property manager specializing in apartments and family homes.',
  });

  const seeker = await upsertUser({
    name: 'Rahul Menon',
    email: 'rahul@nestview.local',
    phone: '+91 99001 77889',
    role: 'seeker',
    bio: 'Looking for a bright 2 BHK rental close to transit.',
  });

  const items = sampleProperties(owner1, owner2);
  for (const prop of items) {
    const withGeo =
      prop.location && typeof prop.location.lat === 'number' && typeof prop.location.lng === 'number'
        ? { ...prop, geoLocation: { type: 'Point', coordinates: [prop.location.lng, prop.location.lat] } }
        : prop;
    await Property.findOneAndUpdate(
      { title: prop.title },
      { $set: withGeo },
      { upsert: true, returnDocument: 'after' }
    );
  }

  // Ensure any user-uploaded properties already in DB also have 3D tour specs & coordinates
  const unconfigured = await Property.find({
    $or: [
      { 'virtualTour.enabled': { $ne: true } },
      { 'virtualTour.rooms': { $size: 0 } },
      { 'location.lat': null },
    ],
  });
  for (const existingProp of unconfigured) {
    const lat = existingProp.location?.lat ?? 13.0827;
    const lng = existingProp.location?.lng ?? 80.2707;
    existingProp.location = { lat, lng };
    existingProp.geoLocation = { type: 'Point', coordinates: [lng, lat] };
    existingProp.virtualTour = {
      ...(existingProp.virtualTour?.toObject?.() || existingProp.virtualTour || {}),
      enabled: true,
      captureMode:
        existingProp.virtualTour?.captureMode && existingProp.virtualTour.captureMode !== 'none'
          ? existingProp.virtualTour.captureMode
          : 'both',
      captureReadiness:
        existingProp.virtualTour?.captureReadiness &&
        existingProp.virtualTour.captureReadiness !== 'not_started'
          ? existingProp.virtualTour.captureReadiness
          : 'ready_for_conversion',
      rooms:
        existingProp.virtualTour?.rooms?.length > 0
          ? existingProp.virtualTour.rooms
          : [
              { name: 'Living Room', roomType: 'living_room', floorLevel: 0, lengthFt: 18, widthFt: 14, heightFt: 10 },
              { name: 'Kitchen', roomType: 'kitchen', floorLevel: 0, lengthFt: 12, widthFt: 10, heightFt: 10 },
              { name: 'Master Bedroom', roomType: 'bedroom', floorLevel: 0, lengthFt: 14, widthFt: 12, heightFt: 10 },
            ],
      panoramas:
        existingProp.virtualTour?.panoramas?.length > 0
          ? existingProp.virtualTour.panoramas
          : existingProp.images?.[0]
            ? [{ panoramaId: `auto-${existingProp._id}`, imageUrl: existingProp.images[0], roomName: 'Main View 360°', isPrimary: true, displayOrder: 0 }]
            : [],
    };
    await existingProp.save();
  }

  // Clean up any old duplicate seeded title from previous seed run
  await Property.deleteOne({ title: 'Pending Review: 4 BHK Penthouse Suite' });
  await Property.deleteOne({ title: 'Contemporary 3 BHK Independent Villa' });
  await Property.deleteOne({ title: 'Sunlit 2 BHK Apartment near Metro Station' });

  const firstLive = await Property.findOne({ status: 'approved' });
  const existingReport = await Report.countDocuments();
  if (existingReport === 0 && firstLive) {
    await Report.create({
      propertyId: firstLive._id,
      reporterId: seeker._id,
      reason: 'misleading_info',
      details: 'Sample report: please verify exact monthly maintenance charges.',
      status: 'open',
    });
  }

  const notifCount = await Notification.countDocuments({ userId: owner1._id });
  if (notifCount === 0) {
    await Notification.create({
      userId: owner1._id,
      title: 'Welcome to NestView',
      message: 'Your sample properties now include spatial capture specs ready for 3D/360 viewing.',
      type: 'success',
    });
  }

  console.log('Seed complete! Demo accounts (password for all: password123):');
  console.log(`- Admin:  ${admin.email}`);
  console.log(`- Owner1: ${owner1.email}`);
  console.log(`- Owner2: ${owner2.email}`);
  console.log(`- Seeker: ${seeker.email}`);

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
