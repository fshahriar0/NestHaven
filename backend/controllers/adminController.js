const User    = require('../models/User');
const Listing = require('../models/Listing');
const Enquiry = require('../models/Enquiry');

// @desc    Platform statistics
// @route   GET /api/admin/stats
const getStats = async (_req, res, next) => {
  try {
    const [totalUsers, totalListings, totalEnquiries, activeListings] = await Promise.all([
      User.countDocuments(),
      Listing.countDocuments(),
      Enquiry.countDocuments(),
      Listing.countDocuments({ status: 'active' }),
    ]);
    res.json({ totalUsers, totalListings, activeListings, totalEnquiries });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all users
// @route   GET /api/admin/users
const getAllUsers = async (_req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    next(err);
  }
};

// @desc    Update user role
// @route   PATCH /api/admin/users/:id/role
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const allowed  = ['buyer', 'seller', 'agent', 'admin'];
    if (!allowed.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deleted' });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all listings (any status)
// @route   GET /api/admin/listings
const getAllListingsAdmin = async (_req, res, next) => {
  try {
    const listings = await Listing.find()
      .populate('owner', 'name email')
      .sort({ createdAt: -1 });
    res.json(listings);
  } catch (err) {
    next(err);
  }
};

// @desc    Get all enquiries
// @route   GET /api/admin/enquiries
const getAllEnquiries = async (_req, res, next) => {
  try {
    const enquiries = await Enquiry.find()
      .populate('listing',  'title location price')
      .populate('sender',   'name email')
      .populate('receiver', 'name email')
      .sort({ createdAt: -1 });
    res.json(enquiries);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getStats,
  getAllUsers,
  updateUserRole,
  deleteUser,
  getAllListingsAdmin,
  getAllEnquiries,
};
