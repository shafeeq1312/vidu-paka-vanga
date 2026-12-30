import mongoose from 'mongoose';

export const ENQUIRY_TYPES = [
  'I am interested in renting.',
  'I want to purchase.',
  'I need more information.',
  'I want to negotiate the price.',
  'I want to visit the property.',
];

export const ENQUIRY_STATUSES = [
  'Pending',
  'Viewed',
  'Responded',
  'Accepted',
  'Rejected',
  'Visit Scheduled',
  'Completed',
  'Cancelled',
];

const enquirySchema = new mongoose.Schema(
  {
    propertyId: {
      type: String,
      required: [true, 'propertyId is required'],
      index: true,
      trim: true,
    },
    propertyName: {
      type: String,
      default: 'Estate360 Residence',
      trim: true,
    },
    senderId: {
      type: String,
      required: [true, 'senderId is required'],
      index: true,
      trim: true,
    },
    recipientId: {
      type: String,
      required: [true, 'recipientId is required'],
      index: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    enquiryType: {
      type: String,
      required: [true, 'Enquiry type is required'],
      enum: {
        values: ENQUIRY_TYPES,
        message: 'Invalid enquiry type',
      },
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: [1500, 'Message cannot exceed 1500 characters'],
    },
    visitDate: {
      type: String,
      default: '',
      trim: true,
    },
    visitTime: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ENQUIRY_STATUSES,
        message: 'Invalid enquiry status',
      },
      default: 'Pending',
      index: true,
    },
    ownerResponse: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Response cannot exceed 1000 characters'],
    },
    postVisitFeedback: {
      rating: {
        type: Number,
        min: 1,
        max: 5,
      },
      likes: {
        type: String,
        default: '',
        trim: true,
        maxlength: [800, 'Likes cannot exceed 800 characters'],
      },
      dislikes: {
        type: String,
        default: '',
        trim: true,
        maxlength: [800, 'Dislikes cannot exceed 800 characters'],
      },
      concerns: {
        type: String,
        default: '',
        trim: true,
        maxlength: [800, 'Concerns cannot exceed 800 characters'],
      },
      unansweredQuestions: {
        type: String,
        default: '',
        trim: true,
        maxlength: [800, 'Unanswered questions cannot exceed 800 characters'],
      },
      summary: {
        type: String,
        default: '',
        trim: true,
      },
      submittedAt: {
        type: Date,
        default: null,
      },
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

const Enquiry = mongoose.model('Member4Enquiry', enquirySchema, 'member4_enquiries');

export default Enquiry;
