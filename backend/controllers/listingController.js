const Listing = require('../models/Listing');

// Accepts JSON body OR multipart FormData where non-file fields are in req.body.data
const parseBody = (req) => {
  if (req.body && req.body.data) {
    try { return JSON.parse(req.body.data); } catch { return req.body; }
  }
  return req.body;
};

// @route   POST /api/listings
// @access  Private (seller/agent/admin)
const createListing = async (req, res, next) => {
  try {
    const body = parseBody(req);
    const imageUrls = (req.files || []).map((f) =>
      f.path || `${process.env.BASE_URL || 'http://localhost:5000'}/uploads/${f.filename}`
    );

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
    });

    res.status(201).json(listing);
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/listings
// @access  Public
const getAllListings = async (req, res, next) => {
  try {
    const {
      type, propertyType, city,
      minPrice, maxPrice, bedrooms,
      sort = 'newest',
      page  = 0,
      limit = 12,
    } = req.query;

    const filter = { status: 'active' };

    if (type)         filter.type                   = type;
    if (propertyType) filter.propertyType            = propertyType;
    if (city)         filter['location.city']        = { $regex: city, $options: 'i' };
    if (bedrooms)     filter['features.bedrooms']    = { $gte: Number(bedrooms) };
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

// @route   GET /api/listings/:id
// @access  Public
const getListingById = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate('owner', 'name email phone avatar');

    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    await Listing.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });

    res.json(listing);
  } catch (err) {
    next(err);
  }
};

// @route   PUT /api/listings/:id
// @access  Private (owner or admin)
const updateListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (listing.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const body = parseBody(req);
    const updates = {
      title:        body.title,
      description:  body.description,
      type:         body.type,
      propertyType: body.propertyType,
      price:        body.price !== undefined ? Number(body.price) : listing.price,
      location:     body.location   || listing.location,
      features:     body.features   || listing.features,
      amenities:    body.amenities  || listing.amenities,
      status:       body.status     || listing.status,
    };

    if (req.files && req.files.length > 0) {
      updates.images = req.files.map((f) =>
        f.path || `${process.env.BASE_URL || 'http://localhost:5000'}/uploads/${f.filename}`
      );
    }

    const updated = await Listing.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// @route   DELETE /api/listings/:id
// @access  Private (owner or admin)
const deleteListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (listing.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await listing.deleteOne();
    res.json({ message: 'Listing removed' });
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/listings/my
// @access  Private
const getMyListings = async (req, res, next) => {
  try {
    const listings = await Listing.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json(listings);
  } catch (err) {
    next(err);
  }
};

module.exports = { createListing, getAllListings, getListingById, updateListing, deleteListing, getMyListings };
