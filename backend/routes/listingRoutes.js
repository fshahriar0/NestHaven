const express = require('express');
const router  = express.Router();
const {
  createListing,
  getAllListings,
  getListingById,
  updateListing,
  deleteListing,
  getMyListings,
} = require('../controllers/listingController');
const { protect, authorise } = require('../middleware/authMiddleware');
const { upload }              = require('../config/cloudinary');

// Public
router.get('/',    getAllListings);

// Private — /my MUST come before /:id or Express matches "my" as an id
router.get('/my',  protect, getMyListings);
router.get('/:id', getListingById);

// Seller / agent only — up to 10 images per listing
router.post(
  '/',
  protect,
  authorise('seller', 'agent', 'admin'),
  upload.array('images', 10),
  createListing
);

router.put(
  '/:id',
  protect,
  upload.array('images', 10),
  updateListing
);

router.delete('/:id', protect, deleteListing);

module.exports = router;
