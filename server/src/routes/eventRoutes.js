const express = require('express');
const {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  publishEvent,
  unpublishEvent,
  closeRegistrations,
  cancelEvent,
  deleteEvent,
} = require('../controllers/eventController');
const {
  getLandingPage,
  updateLandingPage,
  uploadLandingImage,
  getForm,
  updateForm,
  getTickets,
  createTicket,
  updateTicket,
  deleteTicket,
  updateRegistrationSettings,
} = require('../controllers/builderController');
const {
  getEventStats,
  getParticipants,
  getParticipantById,
  exportParticipantsCsv,
} = require('../controllers/participantController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');
const {
  createEventSchema,
  updateEventSchema,
} = require('../validators/event.validator');
const {
  landingPageSchema,
  formBuilderSchema,
  createTicketSchema,
  updateTicketSchema,
  registrationSettingsSchema,
} = require('../validators/builder.validator');

const router = express.Router();

const uploadEventMedia = upload.fields([
  { name: 'banner', maxCount: 1 },
  { name: 'logo', maxCount: 1 },
]);

// All event management routes require an authenticated organization
router.use(protect);

router.post('/', uploadEventMedia, validate(createEventSchema), createEvent);
router.get('/', getEvents);
router.get('/:id', getEventById);
router.put('/:id', uploadEventMedia, validate(updateEventSchema), updateEvent);
router.delete('/:id', deleteEvent);

router.patch('/:id/publish', publishEvent);
router.patch('/:id/unpublish', unpublishEvent);
router.patch('/:id/close-registrations', closeRegistrations);
router.patch('/:id/cancel', cancelEvent);

// Landing page builder routes
router.get('/:id/landing-page', getLandingPage);
router.put('/:id/landing-page', validate(landingPageSchema), updateLandingPage);
router.post('/:id/landing-page/upload', upload.single('image'), uploadLandingImage);

// Registration form builder routes
router.get('/:id/form', getForm);
router.put('/:id/form', validate(formBuilderSchema), updateForm);

// Ticket categories & registration settings routes
router.get('/:id/tickets', getTickets);
router.post('/:id/tickets', validate(createTicketSchema), createTicket);
router.put('/:id/tickets/:ticketId', validate(updateTicketSchema), updateTicket);
router.delete('/:id/tickets/:ticketId', deleteTicket);
router.put(
  '/:id/registration-settings',
  validate(registrationSettingsSchema),
  updateRegistrationSettings
);

// Event stats & participant management routes (/export must stay before /:regId)
router.get('/:id/stats', getEventStats);
router.get('/:id/participants', getParticipants);
router.get('/:id/participants/export', exportParticipantsCsv);
router.get('/:id/participants/:regId', getParticipantById);

module.exports = router;
