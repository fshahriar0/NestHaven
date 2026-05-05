const express = require('express');
const router  = express.Router();
const { getAllAgents, getAgentById, getAgentListings } = require('../controllers/agentController');
const { addReview, getReviews } = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

router.get('/',              getAllAgents);
router.get('/:id',           getAgentById);
router.get('/:id/listings',  getAgentListings);
router.get('/:id/reviews',   getReviews);
router.post('/:id/reviews',  protect, addReview);

module.exports = router;
