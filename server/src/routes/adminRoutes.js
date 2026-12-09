const express = require('express');
const {
  adminLogin,
  getAdminStats,
  getOrganizations,
  getAdminEvents,
  toggleOrganizationStatus,
  toggleEventTakedown,
} = require('../controllers/adminController');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimit');
const { loginSchema } = require('../validators/auth.validator');

const router = express.Router();

// Admin login
router.post('/login', authLimiter, validate(loginSchema), adminLogin);

// Protected admin-only routes
router.use(protect, restrictTo('admin'));

router.get('/stats', getAdminStats);
router.get('/organizations', getOrganizations);
router.get('/events', getAdminEvents);
router.patch('/organizations/:id/status', toggleOrganizationStatus);
router.patch('/events/:id/takedown', toggleEventTakedown);

module.exports = router;
