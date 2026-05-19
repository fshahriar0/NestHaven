const express   = require('express');
const { body }  = require('express-validator');
const rateLimit = require('express-rate-limit');
const router    = express.Router();
const {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  refreshAccessToken,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { upload }  = require('../config/cloudinary');

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }).withMessage('Name too long'),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

const resetPasswordValidation = [
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

// Brute-force protection for sensitive auth endpoints only
const sensitiveAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      30,
  message:  { message: 'Too many requests from this IP. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

// 5 reset attempts per token per 15 minutes
const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      5,
  message:  { message: 'Too many reset attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

router.post('/register',               sensitiveAuthLimiter, registerValidation,                     register);
router.post('/login',                  sensitiveAuthLimiter, loginValidation,                        login);
router.post('/logout',                                                                                logout);
router.get('/profile',                 protect,                                getProfile);
router.put('/profile',                 protect, upload.single('avatar'),       updateProfile);
router.post('/refresh',                                                         refreshAccessToken);
router.get('/verify-email/:token',                                             verifyEmail);
router.post('/resend-verification',    sensitiveAuthLimiter, protect,          resendVerification);
router.post('/forgot-password',                                                forgotPassword);
router.post('/reset-password/:token',  resetLimiter, resetPasswordValidation, resetPassword);

module.exports = router;
