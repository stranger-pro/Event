const QRCode = require('qrcode');
const Event = require('../models/Event');
const LandingPage = require('../models/LandingPage');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  computeRegistrationState,
  registerParticipant,
} = require('../services/registrationService');

// GET /api/public/events/:slug
const getPublicEventBySlug = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').toLowerCase().trim();

  const event = await Event.findOne({
    slug,
    status: 'published',
    isTakenDown: false,
  }).populate('organization', 'name logoUrl description isActive');

  if (!event || !event.organization || !event.organization.isActive) {
    throw new ApiError(404, 'Event not found');
  }

  const [landingPageDoc, formDoc, tickets] = await Promise.all([
    LandingPage.findOne({ event: event._id }).lean(),
    RegistrationForm.findOne({ event: event._id }).lean(),
    TicketCategory.find({ event: event._id }).sort({ order: 1, createdAt: 1 }),
  ]);

  const landingPage = landingPageDoc
    ? {
        ...landingPageDoc,
        sections: (landingPageDoc.sections || [])
          .filter((sec) => sec.enabled)
          .sort((a, b) => a.order - b.order),
      }
    : null;

  const fields = (formDoc?.fields || []).slice().sort((a, b) => a.order - b.order);
  const registrationState = computeRegistrationState(event, tickets);

  res.status(200).json({
    success: true,
    data: {
      event: {
        id: event._id,
        name: event.name,
        description: event.description,
        category: event.category,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        mode: event.mode,
        venue: event.venue,
        organizer: event.organizer,
        contact: event.contact,
        bannerUrl: event.bannerUrl,
        logoUrl: event.logoUrl,
        gallery: event.gallery,
        videoUrl: event.videoUrl,
        slug: event.slug,
        registrationStart: event.registrationStart,
        registrationEnd: event.registrationEnd,
        maxRegistrations: event.maxRegistrations,
        registrationCount: event.registrationCount,
        organization: {
          id: event.organization._id,
          name: event.organization.name,
          logoUrl: event.organization.logoUrl,
          description: event.organization.description,
        },
      },
      landingPage,
      form: { fields },
      tickets,
      registrationState,
    },
    message: 'Public event fetched successfully',
  });
});

// POST /api/public/events/:slug/register
const registerForEvent = asyncHandler(async (req, res) => {
  const result = await registerParticipant(req.params.slug, req.body);

  res.status(201).json({
    success: true,
    data: result,
    message: 'Registration confirmed successfully',
  });
});

// GET /api/public/registrations/:registrationId
const getPublicRegistration = asyncHandler(async (req, res) => {
  const registrationId = String(req.params.registrationId || '')
    .trim()
    .toUpperCase();

  const registration = await Registration.findOne({ registrationId })
    .populate(
      'event',
      'name slug date startTime endTime mode venue organizer contact bannerUrl logoUrl'
    )
    .populate('ticketCategory', 'name description');

  if (!registration) {
    throw new ApiError(404, 'Registration not found');
  }

  res.status(200).json({
    success: true,
    data: { registration },
    message: 'Registration fetched successfully',
  });
});

// GET /api/public/registrations/:registrationId/ticket
const getPublicRegistrationTicketQr = asyncHandler(async (req, res) => {
  const registrationId = String(req.params.registrationId || '')
    .trim()
    .toUpperCase();

  const registration = await Registration.findOne({ registrationId })
    .populate('event', 'name slug')
    .populate('ticketCategory', 'name');

  if (!registration) {
    throw new ApiError(404, 'Registration not found');
  }

  const qrPayload = JSON.stringify({
    registrationId: registration.registrationId,
    event: registration.event?.slug || registration.event?.name,
    ticket: registration.ticketCategory?.name || 'Ticket',
  });

  const pngBuffer = await QRCode.toBuffer(qrPayload, { width: 260, margin: 2 });

  res.setHeader('Content-Type', 'image/png');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${registration.registrationId}-ticket.png"`
  );
  res.status(200).send(pngBuffer);
});

module.exports = {
  getPublicEventBySlug,
  registerForEvent,
  getPublicRegistration,
  getPublicRegistrationTicketQr,
};
