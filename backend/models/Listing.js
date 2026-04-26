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
    required: true
  },
  location: {
    address: { type: String, required: true },
    city: { type: String, required: true },
    country: { type: String, default: 'Finland' },
    postalCode: { type: String }
  },
  features: {
    bedrooms: { type: Number, default: 0 },
    bathrooms: { type: Number, default: 0 },
    area: { type: Number, default: 0 },
    floor: { type: Number, default: 0 },
    parkingSpaces: { type: Number, default: 0 }
  },
  amenities: {
    sauna: { type: Boolean, default: false },
    balcony: { type: Boolean, default: false },
    garden: { type: Boolean, default: false },
    elevator: { type: Boolean, default: false },
    storage: { type: Boolean, default: false },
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
    enum: ['active', 'sold', 'rented', 'inactive'],
    default: 'active'
  },
  views: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Listing', listingSchema);