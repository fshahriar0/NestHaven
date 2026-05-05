const User    = require('../models/User');
const Listing = require('../models/Listing');

// @route   GET /api/v1/agents
const getAllAgents = async (_req, res, next) => {
  try {
    const agents = await User.find({ role: 'agent', deletedAt: null })
      .select('-password -refreshToken -emailVerificationToken -passwordResetToken')
      .sort({ createdAt: -1 });
    res.json(agents);
  } catch (err) { next(err); }
};

// @route   GET /api/v1/agents/:id
const getAgentById = async (req, res, next) => {
  try {
    const agent = await User.findOne({ _id: req.params.id, role: 'agent', deletedAt: null })
      .select('-password -refreshToken -emailVerificationToken -passwordResetToken');
    if (!agent) return res.status(404).json({ message: 'Agent not found' });
    res.json(agent);
  } catch (err) { next(err); }
};

// @route   GET /api/v1/agents/:id/listings
const getAgentListings = async (req, res, next) => {
  try {
    const listings = await Listing.find({ owner: req.params.id, status: 'active', deletedAt: null })
      .populate('owner', 'name email phone avatar')
      .sort({ createdAt: -1 });
    res.json(listings);
  } catch (err) { next(err); }
};

module.exports = { getAllAgents, getAgentById, getAgentListings };
