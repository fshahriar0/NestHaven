const mongoose = require('mongoose');

const enquirySchema = new mongoose.Schema({
  listing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Listing',
    required: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    default: ''
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['unread', 'read', 'replied'],
    default: 'unread'
  }
}, {
  timestamps: true
});

enquirySchema.index({ listing: 1 });
enquirySchema.index({ sender: 1 });
enquirySchema.index({ receiver: 1 });
enquirySchema.index({ receiver: 1, status: 1 });
enquirySchema.index({ createdAt: -1 });
enquirySchema.index({ sender: 1, listing: 1 }, { unique: true });

module.exports = mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema);
