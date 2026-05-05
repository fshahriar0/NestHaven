const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['sale', 'rent', 'new'],
    required: true
  },
  propertyType: {
    type: String,
    enum: ['apartment', 'house', 'villa', 'townhouse', 'cottage', 'studio', 'commercial'],
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  location: {
    address:    { type: String, required: true },
    city:       { type: String, required: true },
    country:    { type: String, default: 'Finland' },
    postalCode: { type: String, default: '' }
  },
  features: {
    bedrooms:      { type: Number, default: 0, min: 0 },
    bathrooms:     { type: Number, default: 0, min: 0 },
    area:          { type: Number, default: 0, min: 0 },
    floor:         { type: Number, default: 0 },
    parkingSpaces: { type: Number, default: 0, min: 0 }
  },
  amenities: {
    sauna:       { type: Boolean, default: false },
    balcony:     { type: Boolean, default: false },
    garden:      { type: Boolean, default: false },
    elevator:    { type: Boolean, default: false },
    storage:     { type: Boolean, default: false },
    petFriendly: { type: Boolean, default: false }
  },
  images: [{ type: String }],
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'pending', 'sold', 'rented', 'inactive'],
    default: 'active'
  },
  views: {
    type: Number,
    default: 0,
    min: 0
  },

  // Admin moderation — listings start as 'pending' until admin approves
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },

  // Soft delete
  deletedAt: { type: Date, default: null },
}, {
  timestamps: true
});

// Single-field indexes for common filters
listingSchema.index({ 'location.city': 1 });
listingSchema.index({ price: 1 });
listingSchema.index({ type: 1 });
listingSchema.index({ propertyType: 1 });
listingSchema.index({ status: 1 });
listingSchema.index({ createdAt: -1 });
listingSchema.index({ owner: 1 });

// Compound index for the most common search: approval + city + type + price
listingSchema.index({ approvalStatus: 1, status: 1, 'location.city': 1, type: 1, price: 1 });

// Text index for future full-text search capability
listingSchema.index({ title: 'text', description: 'text' });
listingSchema.index({ deletedAt: 1 });

module.exports = mongoose.models.Listing || mongoose.model('Listing', listingSchema);
