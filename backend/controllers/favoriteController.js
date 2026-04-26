const Favorite = require('../models/Favorite');
const Listing  = require('../models/Listing');

// @desc    Toggle save / unsave a listing
// @route   POST /api/favorites/:listingId
// @access  Private
const toggleFavorite = async (req, res, next) => {
  try {
    const { listingId } = req.params;

    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    const existing = await Favorite.findOne({ user: req.user._id, listing: listingId });

    if (existing) {
      await existing.deleteOne();
      return res.json({ favorited: false, message: 'Removed from favourites' });
    }

    await Favorite.create({ user: req.user._id, listing: listingId });
    res.status(201).json({ favorited: true, message: 'Saved to favourites' });
  } catch (err) {
    next(err);
  }
};

// @desc    Get current user's saved listings
// @route   GET /api/favorites
// @access  Private
const getFavorites = async (req, res, next) => {
  try {
    const favorites = await Favorite.find({ user: req.user._id })
      .populate({
        path: 'listing',
        populate: { path: 'owner', select: 'name email phone avatar' },
      })
      .sort({ createdAt: -1 });

    // Return only the listing objects (filter out any where listing was deleted)
    const listings = favorites
      .filter((f) => f.listing)
      .map((f) => ({ ...f.listing.toObject(), favorited: true }));

    res.json(listings);
  } catch (err) {
    next(err);
  }
};

module.exports = { toggleFavorite, getFavorites };
