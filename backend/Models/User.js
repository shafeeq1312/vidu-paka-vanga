import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxlength: 25,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['seeker', 'owner', 'admin'],
      default: 'seeker',
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      default: '',
      maxlength: 400,
    },
    alternatePhone: {
      type: String,
      default: '',
      trim: true,
      maxlength: 25,
    },
    city: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    address: {
      type: String,
      default: '',
      trim: true,
      maxlength: 240,
    },
    occupation: {
      type: String,
      default: '',
      trim: true,
      maxlength: 100,
    },
    dateOfBirth: {
      type: String,
      default: '',
      trim: true,
      maxlength: 20,
    },
    preferredLanguage: {
      type: String,
      default: 'English',
      trim: true,
      maxlength: 40,
    },
    preferredBudget: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone,
    alternatePhone: this.alternatePhone || '',
    city: this.city || '',
    address: this.address || '',
    occupation: this.occupation || '',
    dateOfBirth: this.dateOfBirth || '',
    preferredLanguage: this.preferredLanguage || 'English',
    preferredBudget: this.preferredBudget || '',
    role: this.role,
    avatarUrl: this.avatarUrl,
    bio: this.bio,
    status: this.status,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export default mongoose.model('User', userSchema);
