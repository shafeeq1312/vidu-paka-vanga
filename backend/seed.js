require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDB } = require('./Config/db');
const User = require('./Models/User');
const Property = require('./Models/Property');
const Notification = require('./Models/M1Notification');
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
      captureMode: 'model_3d',
      captureReadiness: 'needs_capture',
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
      captureMode: 'panorama_360',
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
      captureMode: 'none',
      captureReadiness: 'not_started',
      floorCount: 1,
      ceilingHeightFt: 10,
      rooms: [],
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
      captureMode: 'panorama_360',
      captureReadiness: 'needs_capture',
      floorCount: 2,
      ceilingHeightFt: 10,
      compassHeadingDeg: 270,
      captureDevice: '360_camera',
      lightingCondition: 'natural_daylight',
      imageFormat: '2:1_equirectangular',
      overlapPercent: 75,
      preferredOutputFormat: 'threejs_scene',
      rooms: [],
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
      rooms: [],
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
