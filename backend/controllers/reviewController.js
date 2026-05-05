const Review = require('../models/Review');
const User   = require('../models/User');

// @route   POST /api/v1/agents/:id/reviews
// @access  Private (any verified user who is not the agent)
const addReview = async (req, res, next) => {
  try {
    const agentId = req.params.id;

    if (agentId === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot review yourself' });
    }

    const agent = await User.findOne({ _id: agentId, role: { $in: ['agent', 'seller'] }, deletedAt: null });
    if (!agent) return res.status(404).json({ message: 'Agent not found' });

    const { rating, comment } = req.body;
    const numRating = Number(rating);
    if (!numRating || numRating < 1 || numRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    // Upsert — one review per user per agent
    const review = await Review.findOneAndUpdate(
      { agent: agentId, reviewer: req.user._id },
      { rating: numRating, comment: (comment || '').trim() },
      { upsert: true, new: true, runValidators: true }
    );

    await review.populate('reviewer', 'name avatar');
    res.status(201).json(review);
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/v1/agents/:id/reviews
// @access  Public
const getReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ agent: req.params.id })
      .populate('reviewer', 'name avatar')
      .sort({ createdAt: -1 });

    const averageRating = reviews.length
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
      : 0;

    res.json({ reviews, averageRating, count: reviews.length });
  } catch (err) {
    next(err);
  }
};

module.exports = { addReview, getReviews };
