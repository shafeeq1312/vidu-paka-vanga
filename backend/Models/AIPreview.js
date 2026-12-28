const mongoose = require('mongoose');
const crypto = require('crypto');

const aiPreviewSchema = new mongoose.Schema(
  {
    previewId: {
      type: String,
      required: true,
      unique: true,
      default: () => crypto.randomUUID(),
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    originalImageUrl: {
      type: String,
      required: [true, 'Original property image URL is required'],
      trim: true,
    },
    generatedImageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    roomType: {
      type: String,
      enum: ['living_room', 'bedroom', 'kitchen', 'hall', 'dining', 'bathroom', 'balcony', 'study', 'other'],
      required: [true, 'Room type is required'],
    },
    furniturePrompt: {
      type: String,
      required: [true, 'Furniture prompt is required'],
      trim: true,
      maxlength: 1000,
    },
    furnitureStyle: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    selectedFurniture: {
      type: [String],
      default: [],
    },
    aiProvider: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    generationStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
      index: true,
    },
    errorMessage: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    // Always flags this record as a visualization, never an actual property photo
    isAiPreview: {
      type: Boolean,
      default: true,
      immutable: true,
    },
  },
  { timestamps: true }
);

aiPreviewSchema.index({ propertyId: 1, createdAt: -1 });
aiPreviewSchema.index({ createdBy: 1, createdAt: -1 });

module.exports = mongoose.model('AIPreview', aiPreviewSchema);
