const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
  },
  phone: {
    type: String,
    default: '',
  },
  role: {
    type: String,
    enum: ['buyer', 'seller', 'agent', 'admin'],
    default: 'buyer',
  },
  avatar: {
    type: String,
    default: '',
  },
  savedListings: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Listing',
  }],

  // Email verification
  emailVerified:             { type: Boolean, default: false },
  emailVerificationToken:    { type: String },
  emailVerificationExpires:  { type: Date },

  // Password reset
  passwordResetToken:   { type: String },
  passwordResetExpires: { type: Date },

  // Refresh token (stored hashed)
  refreshToken:        { type: String },
  refreshTokenExpires: { type: Date },

  // Agent verification — admin must approve before agent can post listings
  agentVerified:           { type: Boolean, default: false },
  agentVerificationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: null },

  // Soft delete
  deletedAt: { type: Date, default: null },
}, {
  timestamps: true,
});

userSchema.index({ role: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ deletedAt: 1 });
userSchema.index({ agentVerificationStatus: 1 });

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
