const Enquiry    = require('../models/Enquiry');
const Listing    = require('../models/Listing');
const User       = require('../models/User');
const sendEmail  = require('../utils/sendEmail');
const { validationResult } = require('express-validator');

const esc = (s) =>
  String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

// @route   POST /api/v1/enquiries
// @access  Private
const sendEnquiry = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    if (!req.user.emailVerified) {
      return res.status(403).json({ message: 'Please verify your email address before sending enquiries' });
    }

    const { listingId, name, email, phone, message } = req.body;

    const listing = await Listing.findOne({ _id: listingId, deletedAt: null, approvalStatus: 'approved' });
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (listing.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot enquire about your own listing' });
    }

    const alreadySent = await Enquiry.exists({ sender: req.user._id, listing: listingId });
    if (alreadySent) {
      return res.status(409).json({ message: 'You have already sent an enquiry for this listing' });
    }

    const enquiry = await Enquiry.create({
      listing:  listingId,
      sender:   req.user._id,
      receiver: listing.owner,
      name,
      email,
      phone:    phone || '',
      message,
    });

    const populated = await enquiry.populate([
      { path: 'listing',  select: 'title location price' },
      { path: 'sender',   select: 'name email' },
      { path: 'receiver', select: 'name email' },
    ]);

    // Notify listing owner by email (fire-and-forget)
    const owner = await User.findById(listing.owner).select('name email');
    if (owner) {
      const listingUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/properties/${listing._id}`;
      sendEmail({
        to:      owner.email,
        subject: `New enquiry on "${listing.title}"`,
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#0f0f0d;padding:40px;color:#f5f0e8">
            <h2 style="color:#c9a96e;font-weight:300;margin-bottom:8px">New Enquiry Received</h2>
            <p style="color:#e8dece;margin-bottom:4px">Hi ${esc(owner.name)}, you have a new enquiry on your listing:</p>
            <p style="color:#c9a96e;margin-bottom:24px;font-style:italic">${esc(listing.title)}</p>
            <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
              <tr><td style="color:#888;padding:6px 0;width:80px">From</td><td style="color:#e8dece">${esc(name)}</td></tr>
              <tr><td style="color:#888;padding:6px 0">Email</td><td style="color:#e8dece">${esc(email)}</td></tr>
              ${phone ? `<tr><td style="color:#888;padding:6px 0">Phone</td><td style="color:#e8dece">${esc(phone)}</td></tr>` : ''}
            </table>
            <div style="background:#1a1a17;border-left:3px solid #c9a96e;padding:16px;margin-bottom:24px">
              <p style="color:#e8dece;margin:0;line-height:1.6">${esc(message)}</p>
            </div>
            <a href="${listingUrl}" style="display:inline-block;background:#c9a96e;color:#0f0f0d;padding:12px 28px;text-decoration:none;font-weight:600;letter-spacing:1px">
              VIEW LISTING
            </a>
            <p style="color:#888;font-size:12px;margin-top:24px">Log in to your NestHaven dashboard to manage enquiries.</p>
          </div>`,
      }).catch(() => {});
    }

    res.status(201).json({ enquiry: populated, message: 'Enquiry sent successfully' });
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/v1/enquiries/received
// @access  Private
const getReceivedEnquiries = async (req, res, next) => {
  try {
    const { page = 0, limit = 20 } = req.query;
    const pageNum  = Math.max(0, parseInt(page,  10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const filter   = { receiver: req.user._id };

    const [content, totalElements] = await Promise.all([
      Enquiry.find(filter)
        .populate('listing', 'title location price images')
        .populate('sender',  'name email phone')
        .sort({ createdAt: -1 })
        .skip(pageNum * limitNum)
        .limit(limitNum),
      Enquiry.countDocuments(filter),
    ]);

    res.json({
      content,
      totalElements,
      totalPages: Math.ceil(totalElements / limitNum),
      page:       pageNum,
    });
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/v1/enquiries/sent
// @access  Private
const getSentEnquiries = async (req, res, next) => {
  try {
    const { page = 0, limit = 20 } = req.query;
    const pageNum  = Math.max(0, parseInt(page,  10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const filter   = { sender: req.user._id };

    const [content, totalElements] = await Promise.all([
      Enquiry.find(filter)
        .populate('listing',  'title location price images')
        .populate('receiver', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(pageNum * limitNum)
        .limit(limitNum),
      Enquiry.countDocuments(filter),
    ]);

    res.json({
      content,
      totalElements,
      totalPages: Math.ceil(totalElements / limitNum),
      page:       pageNum,
    });
  } catch (err) {
    next(err);
  }
};

// @route   PUT /api/v1/enquiries/:id/read
// @access  Private (receiver only)
const markAsRead = async (req, res, next) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) return res.status(404).json({ message: 'Enquiry not found' });

    if (enquiry.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    enquiry.status = 'read';
    await enquiry.save();
    res.json({ message: 'Enquiry marked as read' });
  } catch (err) {
    next(err);
  }
};

// @route   DELETE /api/v1/enquiries/:id
// @access  Private (sender or receiver)
const deleteEnquiry = async (req, res, next) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) return res.status(404).json({ message: 'Enquiry not found' });

    const uid = req.user._id.toString();
    if (enquiry.sender.toString() !== uid && enquiry.receiver.toString() !== uid) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await enquiry.deleteOne();
    res.json({ message: 'Enquiry deleted successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = { sendEnquiry, getReceivedEnquiries, getSentEnquiries, markAsRead, deleteEnquiry };
