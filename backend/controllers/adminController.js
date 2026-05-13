const User       = require('../models/User');
const Listing    = require('../models/Listing');
const Enquiry    = require('../models/Enquiry');
const sendEmail  = require('../utils/sendEmail');

const esc = (s) =>
  String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

const CLIENT_URL = () => process.env.CLIENT_URL || 'http://localhost:5173';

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

    sendEmail({
      to:      user.email,
      subject: 'Your NestHaven agent account has been approved',
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#0f0f0d;padding:40px;color:#f5f0e8">
          <h2 style="color:#c9a96e;font-weight:300;margin-bottom:8px">Agent Account Approved</h2>
          <p style="color:#e8dece;margin-bottom:24px">
            Hi ${esc(user.name)}, your agent account on NestHaven has been verified and approved.
            You can now list properties on the platform.
          </p>
          <a href="${CLIENT_URL()}/dashboard/add"
             style="display:inline-block;background:#c9a96e;color:#0f0f0d;padding:12px 28px;text-decoration:none;font-weight:600;letter-spacing:1px">
            POST YOUR FIRST LISTING
          </a>
          <p style="color:#888;font-size:12px;margin-top:24px">NestHaven — Premium Property Marketplace</p>
        </div>`,
    }).catch(() => {});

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

    sendEmail({
      to:      user.email,
      subject: 'Update on your NestHaven agent application',
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#0f0f0d;padding:40px;color:#f5f0e8">
          <h2 style="color:#c9a96e;font-weight:300;margin-bottom:8px">Agent Application Update</h2>
          <p style="color:#e8dece;margin-bottom:24px">
            Hi ${esc(user.name)}, after review your agent application was not approved at this time.
            If you believe this is an error or would like to provide additional information,
            please contact our support team.
          </p>
          <a href="${CLIENT_URL()}/contact"
             style="display:inline-block;border:1px solid #c9a96e;color:#c9a96e;padding:12px 28px;text-decoration:none;font-weight:600;letter-spacing:1px">
            CONTACT SUPPORT
          </a>
          <p style="color:#888;font-size:12px;margin-top:24px">NestHaven — Premium Property Marketplace</p>
        </div>`,
    }).catch(() => {});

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

    const listingUrl = `${CLIENT_URL()}/properties/${listing._id}`;
    sendEmail({
      to:      listing.owner.email,
      subject: `Your listing "${listing.title}" is now live`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#0f0f0d;padding:40px;color:#f5f0e8">
          <h2 style="color:#c9a96e;font-weight:300;margin-bottom:8px">Listing Approved</h2>
          <p style="color:#e8dece;margin-bottom:4px">Hi ${esc(listing.owner.name)}, great news!</p>
          <p style="color:#c9a96e;margin-bottom:24px;font-style:italic">${esc(listing.title)}</p>
          <p style="color:#e8dece;margin-bottom:24px">
            Your listing has been reviewed and is now publicly visible on NestHaven.
            Prospective buyers and renters can find it starting right now.
          </p>
          <a href="${listingUrl}"
             style="display:inline-block;background:#c9a96e;color:#0f0f0d;padding:12px 28px;text-decoration:none;font-weight:600;letter-spacing:1px">
            VIEW YOUR LISTING
          </a>
          <p style="color:#888;font-size:12px;margin-top:24px">NestHaven — Premium Property Marketplace</p>
        </div>`,
    }).catch(() => {});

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

    sendEmail({
      to:      listing.owner.email,
      subject: `Update on your listing "${listing.title}"`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#0f0f0d;padding:40px;color:#f5f0e8">
          <h2 style="color:#c9a96e;font-weight:300;margin-bottom:8px">Listing Review Update</h2>
          <p style="color:#e8dece;margin-bottom:4px">Hi ${esc(listing.owner.name)},</p>
          <p style="color:#c9a96e;margin-bottom:24px;font-style:italic">${esc(listing.title)}</p>
          <p style="color:#e8dece;margin-bottom:24px">
            After review, your listing was not approved in its current form.
            Please log in to your dashboard to review the listing details.
            You may edit and resubmit it for approval after making the necessary changes.
          </p>
          <a href="${CLIENT_URL()}/dashboard"
             style="display:inline-block;background:#c9a96e;color:#0f0f0d;padding:12px 28px;text-decoration:none;font-weight:600;letter-spacing:1px">
            GO TO DASHBOARD
          </a>
          <p style="color:#888;font-size:12px;margin-top:24px">NestHaven — Premium Property Marketplace</p>
        </div>`,
    }).catch(() => {});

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
