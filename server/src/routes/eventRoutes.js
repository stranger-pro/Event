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
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');
const {
  createEventSchema,
  updateEventSchema,
} = require('../validators/event.validator');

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

module.exports = router;
