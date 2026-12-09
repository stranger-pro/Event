const express = require('express');
const {
  getPublicEventBySlug,
  registerForEvent,
  getPublicRegistration,
  getPublicRegistrationTicketQr,
} = require('../controllers/publicController');
const { registerLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.get('/events/:slug', getPublicEventBySlug);
router.post('/events/:slug/register', registerLimiter, registerForEvent);
router.get('/registrations/:registrationId', getPublicRegistration);
router.get('/registrations/:registrationId/ticket', getPublicRegistrationTicketQr);

module.exports = router;
