const Listing = require('../models/Listing');
const { processImages } = require('../config/cloudinary');
const aiSearch = require('../utils/aiSearch');

const { VALID_AMENITIES } = aiSearch;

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

const SORT_MAP = {
  newest:     { createdAt: -1 },
  price_asc:  { price:  1 },
  price_desc: { price: -1 },
};

// Builds the MongoDB filter for public listing search. Shared by the regular
// filter search and the AI search, so both apply exactly the same rules.
const buildListingFilter = ({ type, propertyType, city, minPrice, maxPrice, bedrooms, amenities } = {}) => {
  // Only show approved listings publicly
  const filter = { status: 'active', deletedAt: null, approvalStatus: 'approved' };

  if (VALID_TYPES.includes(type))                  filter.type         = type;
  if (VALID_PROPERTY_TYPES.includes(propertyType)) filter.propertyType = propertyType;
  if (city && typeof city === 'string') {
    const safeCity = city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter['location.city'] = { $regex: safeCity, $options: 'i' };
  }
  if (bedrooms && Number.isFinite(Number(bedrooms))) {
    filter['features.bedrooms'] = { $gte: Number(bedrooms) };
  }
  const min = Number(minPrice);
  const max = Number(maxPrice);
  if ((minPrice && Number.isFinite(min)) || (maxPrice && Number.isFinite(max))) {
    filter.price = {};
    if (minPrice && Number.isFinite(min)) filter.price.$gte = min;
    if (maxPrice && Number.isFinite(max)) filter.price.$lte = max;
  }

  // Accepts "sauna,balcony" (query string) or ['sauna', 'balcony']
  const amenityList = Array.isArray(amenities)
    ? amenities
    : typeof amenities === 'string' ? amenities.split(',') : [];
  amenityList
    .map((a) => String(a).trim())
    .filter((a) => VALID_AMENITIES.includes(a))
    .forEach((a) => { filter[`amenities.${a}`] = true; });

  return filter;
};

const findListingsPage = async (filter, { sort = 'newest', page = 0, limit = 12 } = {}) => {
  const sortOrder = SORT_MAP[sort] || SORT_MAP.newest;
  const pageNum   = Math.max(0, parseInt(page,  10) || 0);
  const limitNum  = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip      = pageNum * limitNum;

  const [content, totalElements] = await Promise.all([
    Listing.find(filter)
      .populate('owner', 'name email phone avatar')
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum),
    Listing.countDocuments(filter),
  ]);

  return {
    content,
    totalElements,
    totalPages: Math.ceil(totalElements / limitNum),
    page:       pageNum,
  };
};

// @route   GET /api/v1/listings
// @access  Public
const getAllListings = async (req, res, next) => {
  try {
    const { sort = 'newest', page = 0, limit = 12 } = req.query;
    const filter = buildListingFilter(req.query);
    res.json(await findListingsPage(filter, { sort, page, limit }));
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/v1/listings/ai-search/status
// @access  Public
// Lets the frontend hide AI features when no Claude API key is configured.
const getAiSearchStatus = (req, res) => {
  res.json({ available: aiSearch.isAvailable() });
};

// @route   POST /api/v1/listings/ai-search
// @body   { query: "2-bedroom flat in Vaasa under 900 with a balcony", page?, limit? }
// @access  Public (rate limited)
// Claude turns the text into filters; the filters are validated and then run
// through the same query as the regular search.
const aiSearchListings = async (req, res, next) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query) {
      return res.status(400).json({ message: 'Please describe what you are looking for.' });
    }
    if (query.length > aiSearch.MAX_QUERY_LENGTH) {
      return res.status(400).json({
        message: `Search text must be under ${aiSearch.MAX_QUERY_LENGTH} characters.`,
      });
    }
    if (!aiSearch.isAvailable()) {
      return res.status(503).json({ message: 'AI search is not available right now. Please use the filters.' });
    }

    let filters;
    try {
      filters = await aiSearch.parseSearchQuery(query);
    } catch (err) {
      console.error('AI search failed:', err.message);
      return res.status(502).json({ message: 'AI search is temporarily unavailable. Please use the filters.' });
    }

    const { page = 0, limit = 12 } = req.body;
    const results = await findListingsPage(buildListingFilter(filters), {
      sort: filters.sort, page, limit,
    });

    res.json({ query, filters, ...results });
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

module.exports = {
  createListing, getAllListings, getListingById, updateListing, deleteListing, getMyListings,
  aiSearchListings, getAiSearchStatus, buildListingFilter,
};
