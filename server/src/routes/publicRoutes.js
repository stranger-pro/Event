const express = require('express');
const {
  getPublicEvents,
  getPublicEventBySlug,
  registerForEvent,
  getPublicRegistration,
  getPublicRegistrationTicketQr,
} = require('../controllers/publicController');
const { protect, optionalAuth } = require('../middleware/auth');
const { registerLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.get('/events', optionalAuth, getPublicEvents);
router.get('/events/:slug', optionalAuth, getPublicEventBySlug);
router.post('/events/:slug/register', registerLimiter, protect, registerForEvent);
router.get('/registrations/:registrationId', getPublicRegistration);
router.get('/registrations/:registrationId/ticket', getPublicRegistrationTicketQr);

module.exports = router;
