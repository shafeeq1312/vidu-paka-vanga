const mongoose = require('mongoose');
const crypto = require('crypto');

const panoramaRecordSchema = new mongoose.Schema(
  {
    panoramaId: {
      type: String,
      required: true,
      default: () => crypto.randomUUID(),
    },
    imageUrl: { type: String, required: true, trim: true },
    originalFileName: { type: String, default: '', trim: true },
    format: { type: String, default: '', trim: true, lowercase: true }, // e.g. jpg, png, webp, hdr
    roomName: { type: String, default: '', trim: true, maxlength: 100 },
    roomDescription: { type: String, default: '', trim: true, maxlength: 500 },
    imageWidth: { type: Number, min: 1, default: null },
    imageHeight: { type: Number, min: 1, default: null },
    fileSize: { type: Number, min: 0, default: null }, // bytes
    projectionType: {
      type: String,
      default: 'equirectangular',
      trim: true,
      lowercase: true, // extensible: equirectangular, cubemap, cylindrical, etc.
    },
    isPrimary: { type: Boolean, default: false },
    displayOrder: { type: Number, min: 0, default: 0 },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const model3dRecordSchema = new mongoose.Schema(
  {
    modelId: {
      type: String,
      required: true,
      default: () => crypto.randomUUID(),
    },
    modelUrl: { type: String, required: true, trim: true },
    originalFileName: { type: String, default: '', trim: true },
    format: { type: String, default: '', trim: true, uppercase: true }, // e.g. GLB, GLTF, OBJ, USDZ
    modelName: { type: String, default: '', trim: true, maxlength: 120 },
    modelDescription: { type: String, default: '', trim: true, maxlength: 600 },
    fileSize: { type: Number, min: 0, default: null }, // bytes
    thumbnailUrl: { type: String, default: '', trim: true },
    isPrimary: { type: Boolean, default: false },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const roomCaptureSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    roomType: {
      type: String,
      enum: ['living_room', 'bedroom', 'kitchen', 'bathroom', 'balcony', 'dining', 'study', 'hallway', 'exterior', 'other'],
      default: 'living_room',
    },
    floorLevel: { type: Number, default: 0 },
    lengthFt: { type: Number, min: 0, default: null },
    widthFt: { type: Number, min: 0, default: null },
    heightFt: { type: Number, min: 0, default: 10 },
    entryAngleDeg: { type: Number, min: 0, max: 359, default: 0 },
    connectedRooms: { type: [String], default: [] },
    captureNotes: { type: String, default: '', maxlength: 300 },
  },
  { _id: false }
);

const panoramaNodeSchema = new mongoose.Schema(
  {
    label: { type: String, default: 'Room View', trim: true },
    url: { type: String, required: true },
    roomName: { type: String, default: '' },
    floorLevel: { type: Number, default: 0 },
    yawDeg: { type: Number, min: 0, max: 359, default: 0 },
    pitchDeg: { type: Number, min: -90, max: 90, default: 0 },
    linkedToRoom: { type: String, default: '' },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 3000,
    },
    listingType: {
      type: String,
      enum: ['rent', 'sale'],
      required: [true, 'Listing type (rent or sale) is required'],
      index: true,
    },
    propertyType: {
      type: String,
      enum: ['house', 'apartment', 'villa', 'studio', 'townhouse', 'other'],
      required: [true, 'Property type is required'],
      index: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
      index: true,
    },
    bedrooms: {
      type: Number,
      required: [true, 'Bedrooms count is required'],
      min: 0,
      max: 50,
    },
    bathrooms: {
      type: Number,
      required: [true, 'Bathrooms count is required'],
      min: 0,
      max: 50,
    },
    builtUpArea: {
      type: Number,
      required: [true, 'Built-up area is required'],
      min: 1,
    },
    areaUnit: {
      type: String,
      enum: ['sqft', 'sqm'],
      default: 'sqft',
    },
    furnishing: {
      type: String,
      enum: ['furnished', 'semi-furnished', 'unfurnished'],
      default: 'unfurnished',
    },
    amenities: {
      type: [String],
      default: [],
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      index: true,
    },
    area: {
      type: String,
      required: [true, 'Locality / area is required'],
      trim: true,
    },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    geoLocation: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number], // [lng, lat]
        default: undefined,
      },
    },
    images: {
      type: [String],
      default: [],
    },
    // Structured inputs prepared for a separate 3D / 360-degree conversion & viewing module
    panoramaUrls: {
      type: [panoramaNodeSchema],
      default: [],
    },
    model3dUrl: {
      type: String,
      default: '',
    },
    virtualTour: {
      // Optional Member 3 virtual tour metadata & raw media records (all optional for backward compatibility)
      enabled: { type: Boolean, default: false },
      virtualTourTitle: { type: String, default: '', trim: true, maxlength: 140 },
      virtualTourDescription: { type: String, default: '', trim: true, maxlength: 1000 },
      panoramas: {
        type: [panoramaRecordSchema],
        default: [],
      },
      models3d: {
        type: [model3dRecordSchema],
        default: [],
      },
      // Existing Member 2 capture-readiness metadata preserved untouched
      captureMode: {
        type: String,
        enum: ['none', 'panorama_360', 'model_3d', 'both'],
        default: 'none',
      },
      captureReadiness: {
        type: String,
        enum: ['not_started', 'needs_capture', 'ready_for_conversion', 'published'],
        default: 'not_started',
      },
      floorCount: { type: Number, min: 1, max: 50, default: 1 },
      ceilingHeightFt: { type: Number, min: 6, max: 40, default: 10 },
      compassHeadingDeg: { type: Number, min: 0, max: 359, default: null },
      captureDevice: {
        type: String,
        enum: ['', 'smartphone', '360_camera', 'dslr_fisheye', 'lidar_scanner', 'blender_cad'],
        default: '',
      },
      lightingCondition: {
        type: String,
        enum: ['', 'natural_daylight', 'warm_indoor', 'mixed', 'studio_even'],
        default: '',
      },
      imageFormat: {
        type: String,
        enum: ['', '2:1_equirectangular', 'cubemap', 'standard_photo'],
        default: '',
      },
      focalLengthMm: { type: Number, min: 1, max: 200, default: null },
      overlapPercent: { type: Number, min: 0, max: 95, default: 70 },
      referenceScaleMeters: { type: Number, min: 0.1, max: 100, default: null },
      preferredOutputFormat: {
        type: String,
        enum: ['', 'glb', 'gltf', 'usd', 'equirectangular_jpg', 'threejs_scene'],
        default: '',
      },
      floorPlanUrl: { type: String, default: '' },
      captureNotes: { type: String, default: '', maxlength: 1000 },
      rooms: {
        type: [roomCaptureSchema],
        default: [],
      },
    },
    status: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'rejected', 'hidden', 'sold', 'rented', 'unavailable'],
      default: 'pending',
      index: true,
    },
    moderationNote: {
      type: String,
      default: '',
      maxlength: 500,
    },
  },
  { timestamps: true }
);

propertySchema.index({ title: 'text', description: 'text', city: 'text', area: 'text', address: 'text' });
propertySchema.index({ geoLocation: '2dsphere' }, { sparse: true });

propertySchema.pre('save', function syncGeoLocation() {
  if (
    this.location &&
    typeof this.location.lat === 'number' &&
    typeof this.location.lng === 'number' &&
    !Number.isNaN(this.location.lat) &&
    !Number.isNaN(this.location.lng)
  ) {
    this.geoLocation = {
      type: 'Point',
      coordinates: [this.location.lng, this.location.lat],
    };
  } else {
    this.geoLocation = undefined;
  }
});

module.exports = mongoose.model('Property', propertySchema);
