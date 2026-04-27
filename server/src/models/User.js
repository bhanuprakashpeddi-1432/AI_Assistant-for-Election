import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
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
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
  },
  passwordHash: {
    type: String,
    required: true,
    select: false, // never return in queries by default
  },
  role: {
    type: String,
    enum: ['voter', 'candidate', 'admin'],
    default: 'voter',
  },
  phone: {
    type: String,
    trim: true,
    match: [/^\+?\d{10,15}$/, 'Please provide a valid phone number'],
  },
  state: { type: String, trim: true },
  constituency: { type: String, trim: true },
  preferredLanguage: {
    type: String,
    enum: ['en', 'hi', 'te'],
    default: 'en',
  },
  lastLogin: Date,
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true,
  toJSON: {
    transform: (doc, ret) => {
      delete ret.passwordHash;
      delete ret.__v;
      return ret;
    },
  },
});

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('passwordHash')) return ;
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
});

// Instance method to compare passwords
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

const User = mongoose.model('User', userSchema);
export default User;
