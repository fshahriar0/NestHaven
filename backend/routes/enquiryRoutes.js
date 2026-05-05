const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  sendEnquiry,
  getReceivedEnquiries,
  getSentEnquiries,
  markAsRead,
  deleteEnquiry
} = require('../controllers/enquiryController');
const { protect } = require('../middleware/authMiddleware');

const enquiryValidation = [
  body('listingId')
    .notEmpty().withMessage('Listing ID is required'),
  body('name')
    .trim().escape()
    .notEmpty().withMessage('Name is required'),
  body('email')
    .trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('phone')
    .optional().trim().escape(),
  body('message')
    .trim().escape()
    .notEmpty().withMessage('Message is required')
    .isLength({ min: 10 }).withMessage('Message must be at least 10 characters')
    .isLength({ max: 2000 }).withMessage('Message must be under 2000 characters'),
];

router.post('/',            protect, enquiryValidation, sendEnquiry);
router.get('/received',     protect, getReceivedEnquiries);
router.get('/sent',         protect, getSentEnquiries);
router.put('/:id/read',     protect, markAsRead);
router.delete('/:id',       protect, deleteEnquiry);

module.exports = router;
