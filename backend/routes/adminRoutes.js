const express = require('express');
const router  = express.Router();
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  getStats,
  getAllUsers,
  updateUserRole,
  deleteUser,
  getAllListingsAdmin,
  getAllEnquiries,
} = require('../controllers/adminController');

router.use(protect, authorizeRoles('admin'));

router.get('/stats',            getStats);
router.get('/users',            getAllUsers);
router.patch('/users/:id/role', updateUserRole);
router.delete('/users/:id',     deleteUser);
router.get('/listings',         getAllListingsAdmin);
router.get('/enquiries',        getAllEnquiries);

module.exports = router;
