const path     = require('path');
const fs       = require('fs');
const Listing  = require('../models/Listing');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

// Convert a multer file to the URL string stored in the DB
const fileToUrl = (file) => {
  if (isCloudinaryConfigured) return file.path; // Cloudinary secure_url
  return `/uploads/${path.basename(file.path)}`; // local URL
};

// When the frontend sends multipart/form-data it bundles all non-file
// fields as a JSON string under the key "data".  Fall back to req.body
// for plain JSON requests (e.g. Postman testing).
const parseBody = (req) =>
  req.body?.data ? JSON.parse(req.body.data) : req.body;

// @desc    Create listing
// @route   POST /api/listings
// @access  Private (seller / agent)
const createListing = async (req, res, next) => {
  try {
    const images = req.files ? req.files.map(fileToUrl) : [];
    const body   = parseBody(req);

    const listing = await Listing.create({
      ...body,
      owner:  req.user._id,
      images,
    });

    res.status(201).json(listing);
  } catch (err) {
    next(err);
  }
};

// @desc    Get all listings (public) with filters & pagination
// @route   GET /api/listings
// @access  Public
const getAllListings = async (req, res, next) => {
  try {
    const {
      type, propertyType, city,
      minPrice, maxPrice, bedrooms,
      page = 0, limit = 12, sort = 'newest',
    } = req.query;

    const filter = { status: 'active' };

    if (type)         filter.type = type;
    if (propertyType) filter.propertyType = propertyType;
    if (city)         filter['location.city'] = { $regex: city, $options: 'i' };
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
    const sortOption = sortMap[sort] || sortMap.newest;

    const pageNum  = Math.max(0, Number(page));
    const limitNum = Math.min(50, Math.max(1, Number(limit)));
    const skip     = pageNum * limitNum;

    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .populate('owner', 'name email phone avatar')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum),
      Listing.countDocuments(filter),
    ]);

    res.json({
      content:       listings,
      page:          pageNum,
      size:          limitNum,
      totalElements: total,
      totalPages:    Math.ceil(total / limitNum),
      last:          pageNum >= Math.ceil(total / limitNum) - 1,
      first:         pageNum === 0,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single listing
// @route   GET /api/listings/:id
// @access  Public
const getListingById = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate('owner', 'name email phone avatar');

    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    listing.views += 1;
    await listing.save();

    res.json(listing);
  } catch (err) {
    next(err);
  }
};

// @desc    Update listing
// @route   PUT /api/listings/:id
// @access  Private (owner)
const updateListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (listing.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const body = parseBody(req);

    // If new images uploaded, delete old ones
    if (req.files && req.files.length > 0) {
      for (const url of listing.images) {
        if (isCloudinaryConfigured) {
          const publicId = url.split('/').slice(-2).join('/').replace(/\.[^.]+$/, '');
          await cloudinary.uploader.destroy(publicId).catch(() => {});
        } else {
          const filePath = path.join(__dirname, '../uploads', path.basename(url));
          fs.unlink(filePath, () => {});
        }
      }
      body.images = req.files.map(fileToUrl);
    }

    const updated = await Listing.findByIdAndUpdate(
      req.params.id,
      body,
      { new: true, runValidators: true }
    );

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete listing
// @route   DELETE /api/listings/:id
// @access  Private (owner or admin)
const deleteListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    const isOwner = listing.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    for (const url of listing.images) {
      if (isCloudinaryConfigured) {
        const publicId = url.split('/').slice(-2).join('/').replace(/\.[^.]+$/, '');
        await cloudinary.uploader.destroy(publicId).catch(() => {});
      } else {
        const filePath = path.join(__dirname, '../uploads', path.basename(url));
        fs.unlink(filePath, () => {});
      }
    }

    await listing.deleteOne();
    res.json({ message: 'Listing removed' });
  } catch (err) {
    next(err);
  }
};

// @desc    Get current user's listings
// @route   GET /api/listings/my
// @access  Private
const getMyListings = async (req, res, next) => {
  try {
    const listings = await Listing.find({ owner: req.user._id })
      .sort({ createdAt: -1 });
    res.json(listings);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createListing,
  getAllListings,
  getListingById,
  updateListing,
  deleteListing,
  getMyListings,
};
