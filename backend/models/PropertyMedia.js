import mongoose from 'mongoose';

const panoramaSchema = new mongoose.Schema(
  {
    roomName: { type: String, required: true, trim: true },
    imageUrl: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const model3dSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    modelUrl: { type: String, required: true },
    format: { type: String, default: 'glb' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const propertyMediaSchema = new mongoose.Schema(
  {
    propertyId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    name: { type: String, default: '' },
    district: { type: String, default: '', index: true },
    area: { type: String, default: '' },
    locationLabel: { type: String, default: '' },
    listingType: { type: String, enum: ['sale', 'rent'], default: 'sale' },
    type: { type: String, default: '' },
    priceLabel: { type: String, default: '' },
    priceInLakhs: { type: Number, default: 0 },
    rentMonthly: { type: Number, default: 0 },
    bedrooms: { type: Number, default: 3 },
    bathrooms: { type: Number, default: 2 },
    areaSqft: { type: String, default: '' },
    areaSqftNum: { type: Number, default: 1500 },
    furnishing: { type: String, default: '' },
    facing: { type: String, default: '' },
    parking: { type: String, default: '' },
    architectureStyle: { type: String, default: 'courtyard-villa' },
    themeColor: { type: String, default: '#9c7a54' },
    highlights: { type: [String], default: [] },
    description: { type: String, default: '' },
    photos: { type: [String], default: [] },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    // GeoJSON Point in [longitude, latitude] order with 2dsphere index
    geoLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    panoramas: { type: [panoramaSchema], default: [] },
    models3d: { type: [model3dSchema], default: [] },
  },
  { versionKey: false }
);

propertyMediaSchema.index({ geoLocation: '2dsphere' });

const PropertyMedia = mongoose.model('PropertyMedia', propertyMediaSchema);

export default PropertyMedia;
