const Listing = require('../models/Listing');
const { processImages } = require('../config/cloudinary');

// Accepts JSON body OR multipart FormData where non-file fields are in req.body.data
const parseBody = (req) => {
  if (req.body && req.body.data) {
    try { return JSON.parse(req.body.data); } catch { return req.body; }
  }
  return req.body;
};

const VALID_TYPES          = ['sale', 'rent', 'new'];
const VALID_PROPERTY_TYPES = ['apartment', 'house', 'villa', 'townhouse', 'cottage', 'studio', 'commercial'];

// Values an owner is allowed to self-assign — admins can set any status via
// the admin panel, but owners cannot mark listings 'sold' or 'rented' directly
// to bypass the moderation workflow.
const OWNER_ALLOWED_STATUSES = new Set(['active', 'inactive']);

const validateListingBody = (body) => {
  const errors = [];
  if (!body.title?.trim())                        errors.push({ field: 'title',       message: 'Title is required' });
  if (body.title?.trim().length > 200)            errors.push({ field: 'title',       message: 'Title must be under 200 characters' });
  if (!body.description?.trim())                  errors.push({ field: 'description', message: 'Description is required' });
  if (body.description?.trim().length > 5000)     errors.push({ field: 'description', message: 'Description must be under 5000 characters' });
  if (!body.price || Number(body.price) < 0.01)  errors.push({ field: 'price',       message: 'Price must be a positive number' });
  if (!VALID_TYPES.includes(body.type))           errors.push({ field: 'type',        message: `Type must be one of: ${VALID_TYPES.join(', ')}` });
  if (!VALID_PROPERTY_TYPES.includes(body.propertyType))
                                                  errors.push({ field: 'propertyType', message: `Property type must be one of: ${VALID_PROPERTY_TYPES.join(', ')}` });
  if (!body.location?.address?.trim())            errors.push({ field: 'address',     message: 'Address is required' });
  if (!body.location?.city?.trim())               errors.push({ field: 'city',        message: 'City is required' });
  return errors;
};

// @route   POST /api/v1/listings
// @access  Private (seller/agent/admin)
const createListing = async (req, res, next) => {
  try {
    // Agents must be verified by admin before posting
    if (req.user.role === 'agent' && !req.user.agentVerified) {
      return res.status(403).json({
        message: 'Your agent account is pending admin verification. You will be notified once approved.',
      });
    }

    const body   = parseBody(req);
    const errors = validateListingBody(body);
    if (errors.length) return res.status(400).json({ errors });

    const imageUrls = await processImages(req.files || []);

    // Admin-created listings are auto-approved; others go to moderation
    const approvalStatus = req.user.role === 'admin' ? 'approved' : 'pending';

    const listing = await Listing.create({
      title:        body.title,
      description:  body.description,
      type:         body.type,
      propertyType: body.propertyType,
      price:        Number(body.price),
      location:     body.location,
      features:     body.features,
      amenities:    body.amenities,
      images:       imageUrls,
      owner:        req.user._id,
      approvalStatus,
    });

    const message = approvalStatus === 'approved'
      ? 'Listing published successfully'
      : 'Listing submitted for admin review. It will appear publicly once approved.';

    res.status(201).json({ listing, message });
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/v1/listings
// @access  Public
const getAllListings = async (req, res, next) => {
  try {
    const {
      type, propertyType, city,
      minPrice, maxPrice, bedrooms,
      sort  = 'newest',
      page  = 0,
      limit = 12,
    } = req.query;

    // Only show approved listings publicly
    const filter = { status: 'active', deletedAt: null, approvalStatus: 'approved' };

    if (type)         filter.type                = type;
    if (propertyType) filter.propertyType         = propertyType;
    if (city) {
      const safeCity = city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter['location.city'] = { $regex: safeCity, $options: 'i' };
    }
    if (bedrooms)     filter['features.bedrooms'] = { $gte: Number(bedrooms) };
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    const sortMap = {
      newest:     { createdAt: -1 },
      price_asc:  { price:  1 },
      price_desc: { price: -1 },
    };
    const sortOrder = sortMap[sort] || sortMap.newest;

    const pageNum  = Math.max(0, parseInt(page,  10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip     = pageNum * limitNum;

    const [content, totalElements] = await Promise.all([
      Listing.find(filter)
        .populate('owner', 'name email phone avatar')
        .sort(sortOrder)
        .skip(skip)
        .limit(limitNum),
      Listing.countDocuments(filter),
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

// @route   GET /api/v1/listings/:id
// @access  Public (approved listings only) / Owner / Admin
const getListingById = async (req, res, next) => {
  try {
    const listing = await Listing.findOne({ _id: req.params.id, deletedAt: null })
      .populate('owner', 'name email phone avatar');

    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    // Non-approved listings are only visible to the owner and admins
    if (listing.approvalStatus !== 'approved') {
      const isOwner = req.user?._id?.toString() === listing.owner._id?.toString();
      const isAdmin = req.user?.role === 'admin';
      if (!isOwner && !isAdmin) {
        return res.status(404).json({ message: 'Listing not found' });
      }
    }

    // Only count views from users who are not the listing owner
    const isOwner = req.user?._id?.toString() === listing.owner._id?.toString();
    if (!isOwner) {
      Listing.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }).catch(() => {});
    }

    res.json(listing);
  } catch (err) {
    next(err);
  }
};

// @route   PUT /api/v1/listings/:id
// @access  Private (owner or admin)
const updateListing = async (req, res, next) => {
  try {
    const listing = await Listing.findOne({ _id: req.params.id, deletedAt: null });
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (listing.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const body   = parseBody(req);
    const errors = validateListingBody(body);
    if (errors.length) return res.status(400).json({ errors });

    // Only allow Cloudinary URLs as existing images to prevent SSRF via the image field
    const CLOUDINARY_PREFIX = 'https://res.cloudinary.com/';
    const existingImages = (Array.isArray(body.existingImages) ? body.existingImages : [])
      .filter((url) => typeof url === 'string' && url.startsWith(CLOUDINARY_PREFIX));
    const newImageUrls   = req.files && req.files.length > 0
      ? await processImages(req.files)
      : [];

    // Owners may only toggle between 'active' and 'inactive'.
    // Admins may set any status (sold, rented, pending, etc.).
    const isAdmin          = req.user.role === 'admin';
    const requestedStatus  = body.status;
    let   resolvedStatus   = listing.status;
    if (requestedStatus) {
      if (isAdmin || OWNER_ALLOWED_STATUSES.has(requestedStatus)) {
        resolvedStatus = requestedStatus;
      }
      // Silently ignore invalid owner status attempts rather than erroring —
      // the listing update still succeeds with the existing status preserved.
    }

    const updates = {
      title:        body.title,
      description:  body.description,
      type:         body.type,
      propertyType: body.propertyType,
      price:        body.price !== undefined ? Number(body.price) : listing.price,
      location:     body.location  || listing.location,
      features:     body.features  || listing.features,
      amenities:    body.amenities || listing.amenities,
      status:       resolvedStatus,
      images:       [...existingImages, ...newImageUrls],
    };

    const updated = await Listing.findByIdAndUpdate(
      req.params.id, updates, { new: true, runValidators: true }
    );
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// @route   DELETE /api/v1/listings/:id
// @access  Private (owner or admin)
const deleteListing = async (req, res, next) => {
  try {
    const listing = await Listing.findOne({ _id: req.params.id, deletedAt: null });
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (listing.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Listing.findByIdAndUpdate(req.params.id, { deletedAt: new Date() });
    res.json({ message: 'Listing removed' });
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/v1/listings/my
// @access  Private — owners see all their listings regardless of approval status
const getMyListings = async (req, res, next) => {
  try {
    const { page = 0, limit = 20 } = req.query;

    const pageNum  = Math.max(0, parseInt(page,  10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip     = pageNum * limitNum;
    const filter   = { owner: req.user._id, deletedAt: null };

    const [content, totalElements] = await Promise.all([
      Listing.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Listing.countDocuments(filter),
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

module.exports = { createListing, getAllListings, getListingById, updateListing, deleteListing, getMyListings };
