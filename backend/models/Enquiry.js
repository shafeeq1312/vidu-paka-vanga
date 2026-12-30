const mongoose = require('mongoose');
const crypto = require('crypto');

const enquirySchema = new mongoose.Schema(
  {
    enquiryId: {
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
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: [true, 'Enquiry message is required'],
      trim: true,
      maxlength: 2000,
    },
    enquiryType: {
      type: String,
      enum: ['general', 'property_visit', 'price_discussion'],
      default: 'general',
    },
    preferredVisitDate: {
      type: Date,
      default: null,
    },
    preferredVisitTime: {
      type: String,
      default: '',
      trim: true,
      maxlength: 40,
    },
    status: {
      type: String,
      enum: ['pending', 'viewed', 'responded', 'accepted', 'rejected', 'closed'],
      default: 'pending',
      index: true,
    },
    ownerResponse: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

enquirySchema.index({ receiverId: 1, status: 1, createdAt: -1 });
enquirySchema.index({ senderId: 1, createdAt: -1 });
enquirySchema.index({ propertyId: 1, createdAt: -1 });

module.exports = mongoose.model('Enquiry', enquirySchema);
