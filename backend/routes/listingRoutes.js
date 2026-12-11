const express    = require('express');
const rateLimit  = require('express-rate-limit');
const router     = express.Router();
const {
  createListing, getAllListings, getListingById,
  updateListing, deleteListing, getMyListings, aiSearchListings, getAiSearchStatus,
} = require('../controllers/listingController');
const { protect, authorizeRoles, optionalProtect } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

const createListingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max:      10,
  message:  { message: 'Too many listings created. Please wait before posting again.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

// Each AI search calls the Claude API, so keep it to a sensible rate per IP
const aiSearchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max:      20,
  message:  { message: 'Too many AI searches. Please wait a few minutes or use the filters.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

// /my must come BEFORE /:id so Express doesn't treat "my" as an id param
router.get('/my', protect, getMyListings);
router.get('/ai-search/status', getAiSearchStatus);
router.post('/ai-search', aiSearchLimiter, aiSearchListings);

router.get('/',    getAllListings);
router.post('/',   protect, authorizeRoles('seller', 'agent', 'admin'), createListingLimiter, upload.array('images', 10), createListing);
router.get('/:id', optionalProtect, getListingById);
router.put('/:id', protect, upload.array('images', 10), updateListing);
router.delete('/:id', protect, deleteListing);

module.exports = router;
