const express = require('express');
const router  = express.Router();
const { toggleFavorite, getFavorites } = require('../controllers/favoriteController');
const { protect } = require('../middleware/authMiddleware');

router.get('/',              protect, getFavorites);
router.post('/:listingId',   protect, toggleFavorite);

module.exports = router;
