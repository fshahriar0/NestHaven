const User    = require('../models/User');
const Listing = require('../models/Listing');
const Enquiry = require('../models/Enquiry');

// @route   GET /api/v1/admin/stats
const getStats = async (_req, res, next) => {
  try {
    const [totalUsers, totalListings, totalEnquiries, activeListings, pendingListings, pendingAgents] = await Promise.all([
      User.countDocuments({ deletedAt: null }),
      Listing.countDocuments({ deletedAt: null }),
      Enquiry.countDocuments(),
      Listing.countDocuments({ status: 'active', approvalStatus: 'approved', deletedAt: null }),
      Listing.countDocuments({ approvalStatus: 'pending', deletedAt: null }),
      User.countDocuments({ role: 'agent', agentVerificationStatus: 'pending', deletedAt: null }),
    ]);
    res.json({ totalUsers, totalListings, activeListings, totalEnquiries, pendingListings, pendingAgents });
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/v1/admin/users?page=0&limit=20&search=
const getAllUsers = async (req, res, next) => {
  try {
    const { page = 0, limit = 20, search = '' } = req.query;
    const pageNum  = Math.max(0, parseInt(page,  10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip     = pageNum * limitNum;

    const filter = { deletedAt: null };
    if (search.trim()) {
      const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name:  { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } },
      ];
    }

    const [users, totalElements] = await Promise.all([
      User.find(filter)
        .select('-password -refreshToken -emailVerificationToken -passwordResetToken')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      User.countDocuments(filter),
    ]);

    res.json({
      content: users,
      totalElements,
      totalPages: Math.ceil(totalElements / limitNum),
      page:       pageNum,
    });
  } catch (err) {
    next(err);
  }
};

// @route   PATCH /api/v1/admin/users/:id/role
const updateUserRole = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot change your own role' });
    }
    const { role } = req.body;
    const allowed  = ['buyer', 'seller', 'agent', 'admin'];
    if (!allowed.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { role },
      { new: true }
    ).select('-password -refreshToken -emailVerificationToken -passwordResetToken');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

// @route   DELETE /api/v1/admin/users/:id  (soft delete)
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own account via admin panel' });
    }
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deactivated' });
  } catch (err) {
    next(err);
  }
};

// @route   PATCH /api/v1/admin/users/:id/verify  — approve agent
const verifyAgent = async (req, res, next) => {
  try {
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'agent', deletedAt: null },
      { agentVerified: true, agentVerificationStatus: 'approved' },
      { new: true }
    ).select('-password -refreshToken -emailVerificationToken -passwordResetToken');
    if (!user) return res.status(404).json({ message: 'Agent not found' });
    res.json({ message: 'Agent approved', user });
  } catch (err) {
    next(err);
  }
};

// @route   PATCH /api/v1/admin/users/:id/reject  — reject agent application
const rejectAgent = async (req, res, next) => {
  try {
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'agent', deletedAt: null },
      { agentVerified: false, agentVerificationStatus: 'rejected' },
      { new: true }
    ).select('-password -refreshToken -emailVerificationToken -passwordResetToken');
    if (!user) return res.status(404).json({ message: 'Agent not found' });
    res.json({ message: 'Agent rejected', user });
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/v1/admin/listings?approvalStatus=pending&page=0
const getAllListingsAdmin = async (req, res, next) => {
  try {
    const { page = 0, limit = 20, approvalStatus = '', includeDeleted = 'false' } = req.query;
    const pageNum  = Math.max(0, parseInt(page,  10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip     = pageNum * limitNum;
    const filter   = includeDeleted === 'true' ? {} : { deletedAt: null };
    if (approvalStatus) filter.approvalStatus = approvalStatus;

    const [listings, totalElements] = await Promise.all([
      Listing.find(filter)
        .populate('owner', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Listing.countDocuments(filter),
    ]);

    res.json({
      content: listings,
      totalElements,
      totalPages: Math.ceil(totalElements / limitNum),
      page:       pageNum,
    });
  } catch (err) {
    next(err);
  }
};

// @route   PATCH /api/v1/admin/listings/:id/approve
const approveListing = async (req, res, next) => {
  try {
    const listing = await Listing.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { approvalStatus: 'approved', status: 'active' },
      { new: true }
    ).populate('owner', 'name email');
    if (!listing) return res.status(404).json({ message: 'Listing not found' });
    res.json({ message: 'Listing approved and now live', listing });
  } catch (err) {
    next(err);
  }
};

// @route   PATCH /api/v1/admin/listings/:id/reject
const rejectListing = async (req, res, next) => {
  try {
    const listing = await Listing.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { approvalStatus: 'rejected', status: 'inactive' },
      { new: true }
    ).populate('owner', 'name email');
    if (!listing) return res.status(404).json({ message: 'Listing not found' });
    res.json({ message: 'Listing rejected', listing });
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/v1/admin/enquiries  — paginated
const getAllEnquiries = async (req, res, next) => {
  try {
    const { page = 0, limit = 20 } = req.query;
    const pageNum  = Math.max(0, parseInt(page,  10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip     = pageNum * limitNum;

    const [enquiries, totalElements] = await Promise.all([
      Enquiry.find()
        .populate('listing',  'title location price')
        .populate('sender',   'name email')
        .populate('receiver', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Enquiry.countDocuments(),
    ]);

    res.json({
      content: enquiries,
      totalElements,
      totalPages: Math.ceil(totalElements / limitNum),
      page:       pageNum,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getStats,
  getAllUsers,
  updateUserRole,
  deleteUser,
  verifyAgent,
  rejectAgent,
  getAllListingsAdmin,
  approveListing,
  rejectListing,
  getAllEnquiries,
};
