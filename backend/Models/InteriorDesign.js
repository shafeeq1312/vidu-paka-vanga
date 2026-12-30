import mongoose from 'mongoose';

const interiorDesignSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: [true, 'userId is required'],
      index: true,
      trim: true,
    },
    propertyId: {
      type: String,
      default: null,
      trim: true,
    },
    originalImageUrl: {
      type: String,
      required: [true, 'Original image URL is required'],
    },
    generatedImageUrl: {
      type: String,
      required: [true, 'Generated image URL is required'],
    },
    roomType: {
      type: String,
      required: [true, 'Room type is required'],
      trim: true,
    },
    designStyle: {
      type: String,
      required: [true, 'Design style is required'],
      trim: true,
    },
    furniture: {
      type: [String],
      default: [],
    },
    wallColor: {
      type: String,
      default: 'Cream',
      trim: true,
    },
    lighting: {
      type: String,
      default: 'Warm',
      trim: true,
    },
    occupancyMode: {
      type: String,
      enum: ['buy', 'rent'],
      default: 'buy',
    },
    customPrompt: {
      type: String,
      default: '',
      maxlength: [600, 'Custom prompt cannot exceed 600 characters'],
      trim: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    provider: {
      type: String,
      default: 'demo',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

const InteriorDesign = mongoose.model('InteriorDesign', interiorDesignSchema);

export default InteriorDesign;
