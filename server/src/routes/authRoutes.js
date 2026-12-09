const express = require('express');
const {
  register,
  login,
  getMe,
  logout,
  updateProfile,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimit');
const {
  registerSchema,
  loginSchema,
  updateProfileSchema,
} = require('../validators/auth.validator');

const router = express.Router();

// Public auth routes (multipart upload parses form fields before Zod validation)
router.post('/register', authLimiter, upload.single('logo'), validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);

// Protected organization routes
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);
router.put('/profile', protect, upload.single('logo'), validate(updateProfileSchema), updateProfile);

module.exports = router;
