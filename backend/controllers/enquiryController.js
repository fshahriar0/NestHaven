const Enquiry = require('../models/Enquiry');
const Listing = require('../models/Listing');
const { validationResult } = require('express-validator');

// @desc    Send an enquiry about a listing
// @route   POST /api/enquiries
// @access  Private
const sendEnquiry = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { listingId, name, email, phone, message } = req.body;

    // Check listing exists
    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Prevent owner from enquiring about own listing
    if (listing.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({
        message: 'You cannot enquire about your own listing'
      });
    }

    const enquiry = await Enquiry.create({
      listing: listingId,
      sender: req.user._id,
      receiver: listing.owner,
      name,
      email,
      phone: phone || '',
      message
    });

    const populated = await enquiry.populate([
      { path: 'listing', select: 'title location price' },
      { path: 'sender', select: 'name email' },
      { path: 'receiver', select: 'name email' }
    ]);

    res.status(201).json({
      enquiry: populated,
      message: 'Enquiry sent successfully'
    });

  } catch (error) {
    console.error('Send enquiry error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get enquiries received (for sellers/agents)
// @route   GET /api/enquiries/received
// @access  Private
const getReceivedEnquiries = async (req, res) => {
  try {
    const enquiries = await Enquiry.find({ receiver: req.user._id })
      .populate('listing', 'title location price images')
      .populate('sender', 'name email phone')
      .sort({ createdAt: -1 });

    res.json(enquiries);
  } catch (error) {
    console.error('Get received enquiries error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get enquiries sent (for buyers)
// @route   GET /api/enquiries/sent
// @access  Private
const getSentEnquiries = async (req, res) => {
  try {
    const enquiries = await Enquiry.find({ sender: req.user._id })
      .populate('listing', 'title location price images')
      .populate('receiver', 'name email phone')
      .sort({ createdAt: -1 });

    res.json(enquiries);
  } catch (error) {
    console.error('Get sent enquiries error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Mark enquiry as read
// @route   PUT /api/enquiries/:id/read
// @access  Private
const markAsRead = async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({ message: 'Enquiry not found' });
    }

    if (enquiry.receiver.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    enquiry.status = 'read';
    await enquiry.save();

    res.json({ message: 'Enquiry marked as read' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete an enquiry
// @route   DELETE /api/enquiries/:id
// @access  Private
const deleteEnquiry = async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({ message: 'Enquiry not found' });
    }

    if (enquiry.sender.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await enquiry.deleteOne();
    res.json({ message: 'Enquiry deleted successfully' });
  } catch (error) {
    console.error('Delete enquiry error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  sendEnquiry,
  getReceivedEnquiries,
  getSentEnquiries,
  markAsRead,
  deleteEnquiry
};