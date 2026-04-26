const express = require('express');
const router  = express.Router();
const User    = require('../models/User');
const Listing = require('../models/Listing');

// GET /api/agents — list all agents
router.get('/', async (_req, res, next) => {
  try {
    const agents = await User.find({ role: 'agent' })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json(agents);
  } catch (err) { next(err); }
});

// GET /api/agents/:id — agent profile
router.get('/:id', async (req, res, next) => {
  try {
    const agent = await User.findOne({ _id: req.params.id, role: 'agent' })
      .select('-password');
    if (!agent) return res.status(404).json({ message: 'Agent not found' });
    res.json(agent);
  } catch (err) { next(err); }
});

// GET /api/agents/:id/listings — agent's active listings
router.get('/:id/listings', async (req, res, next) => {
  try {
    const listings = await Listing.find({ owner: req.params.id, status: 'active' })
      .populate('owner', 'name email phone avatar')
      .sort({ createdAt: -1 });
    res.json(listings);
  } catch (err) { next(err); }
});

module.exports = router;
