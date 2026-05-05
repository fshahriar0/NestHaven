const express = require('express');
const router  = express.Router();
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  getStats,
  getAllUsers,
  updateUserRole,
  deleteUser,
  verifyAgent,
  rejectAgent,
  getAllListingsAdmin,
  approveListing,
  rejectListing,
  getAllEnquiries,
} = require('../controllers/adminController');

router.use(protect, authorizeRoles('admin'));

// Stats
router.get('/stats',                       getStats);

// User management
router.get('/users',                       getAllUsers);
router.patch('/users/:id/role',            updateUserRole);
router.delete('/users/:id',               deleteUser);
router.patch('/users/:id/verify',          verifyAgent);
router.patch('/users/:id/reject',          rejectAgent);

// Listing moderation
router.get('/listings',                    getAllListingsAdmin);
router.patch('/listings/:id/approve',      approveListing);
router.patch('/listings/:id/reject',       rejectListing);

// Enquiry overview
router.get('/enquiries',                   getAllEnquiries);

module.exports = router;
