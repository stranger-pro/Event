const QRCode = require('qrcode');
const Organization = require('../models/Organization');
const Event = require('../models/Event');
const LandingPage = require('../models/LandingPage');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex } = require('../utils/eventHelpers');
const {
  computeRegistrationState,
  registerParticipant,
} = require('../services/registrationService');

// GET /api/public/events
const getPublicEvents = asyncHandler(async (req, res) => {
  const { search, category, page = 1, limit = 12 } = req.query;

  const activeOrgIds = await Organization.find({ isActive: true }).distinct('_id');
  const query = {
    organization: { $in: activeOrgIds },
    status: 'published',
    isTakenDown: false,
  };

  if (category && String(category).trim() && category !== 'All') {
    query.category = String(category).trim();
  }

  if (search && String(search).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(search).trim()), 'i');
    query.$or = [{ name: safeRegex }, { description: safeRegex }, { venue: safeRegex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [events, total] = await Promise.all([
    Event.find(query)
      .populate('organization', 'name logoUrl')
      .sort({ date: 1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Event.countDocuments(query),
  ]);

  const eventIds = events.map((ev) => ev._id);
  const [allTickets, userRegs] =
    eventIds.length > 0
      ? await Promise.all([
        TicketCategory.find({ event: { $in: eventIds } }).lean(),
        req.user
          ? Registration.find({
            event: { $in: eventIds },
            status: 'confirmed',
            $or: [{ user: req.user._id }, { email: req.user.email }],
          })
            .select('event registrationId')
            .lean()
          : Promise.resolve([]),
      ])
      : [[], []];

  const ticketsByEvent = {};
  for (const ticket of allTickets) {
    const key = String(ticket.event);
    if (!ticketsByEvent[key]) ticketsByEvent[key] = [];
    ticketsByEvent[key].push(ticket);
  }

  const userRegByEvent = {};
  for (const reg of userRegs) {
    userRegByEvent[String(reg.event)] = reg.registrationId;
  }

  const formatted = events.map((ev) => {
    const evTickets = ticketsByEvent[String(ev._id)] || [];
    return {
      id: ev._id,
      name: ev.name,
      description: ev.description,
      category: ev.category,
      date: ev.date,
      startTime: ev.startTime,
      endTime: ev.endTime,
      mode: ev.mode,
      venue: ev.venue,
      bannerUrl: ev.bannerUrl,
      logoUrl: ev.logoUrl,
      slug: ev.slug,
      registrationCount: ev.registrationCount,
      maxRegistrations: ev.maxRegistrations,
      registrationState: computeRegistrationState(ev, evTickets),
      userRegistrationId: userRegByEvent[String(ev._id)] || null,
      organization: ev.organization
        ? {
          id: ev.organization._id,
          name: ev.organization.name,
          logoUrl: ev.organization.logoUrl,
        }
        : null,
    };
  });

  res.status(200).json({
    success: true,
    data: {
      events: formatted,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum) || 1,
      },
    },
    message: 'Public events fetched successfully',
  });
});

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

  const [landingPageDoc, formDoc, tickets, existingReg] = await Promise.all([
    LandingPage.findOne({ event: event._id }).lean(),
    RegistrationForm.findOne({ event: event._id }).lean(),
    TicketCategory.find({ event: event._id }).sort({ order: 1, createdAt: 1 }),
    req.user
      ? Registration.findOne({
        event: event._id,
        status: 'confirmed',
        $or: [{ user: req.user._id }, { email: req.user.email }],
      })
        .populate('ticketCategory', 'name')
        .lean()
      : Promise.resolve(null),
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
  const userRegistration = existingReg
    ? {
      registrationId: existingReg.registrationId,
      status: existingReg.status,
      ticketCategory: existingReg.ticketCategory,
      createdAt: existingReg.createdAt,
    }
    : null;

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
      userRegistration,
    },
    message: 'Public event fetched successfully',
  });
});

// POST /api/public/events/:slug/register
const registerForEvent = asyncHandler(async (req, res) => {
  const result = await registerParticipant(
    req.params.slug,
    req.body,
    req.user?._id || null
  );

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
  getPublicEvents,
  getPublicEventBySlug,
  registerForEvent,
  getPublicRegistration,
  getPublicRegistrationTicketQr,
};
