const express = require('express');
const router  = express.Router();
const {
  createListing, getAllListings, getListingById,
  updateListing, deleteListing, getMyListings,
} = require('../controllers/listingController');
const { protect, authorizeRoles, optionalProtect } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

// /my must come BEFORE /:id so Express doesn't treat "my" as an id param
router.get('/my', protect, getMyListings);

router.get('/',    getAllListings);
router.post('/',   protect, authorizeRoles('seller', 'agent', 'admin'), upload.array('images', 10), createListing);
router.get('/:id', optionalProtect, getListingById);
router.put('/:id', protect, upload.array('images', 10), updateListing);
router.delete('/:id', protect, deleteListing);

module.exports = router;
