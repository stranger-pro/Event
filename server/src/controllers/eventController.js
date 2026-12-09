const Event = require('../models/Event');
const LandingPage = require('../models/LandingPage');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateUniqueSlug } = require('../utils/slug');
const {
  getOwnedEvent,
  buildDefaultLandingPage,
  buildDefaultFormFields,
  escapeRegex,
} = require('../utils/eventHelpers');
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require('../services/uploadService');

const VALID_STATUSES = ['draft', 'published', 'unpublished', 'closed', 'cancelled'];

// POST /api/events
const createEvent = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    category,
    date,
    startTime,
    endTime,
    mode,
    venue,
    organizer,
    contact,
    videoUrl,
  } = req.body;

  const slug = await generateUniqueSlug(name);

  let bannerUrl = '';
  let bannerPublicId = '';
  let logoUrl = '';
  let logoPublicId = '';

  try {
    if (req.files?.banner?.[0]) {
      const uploadedBanner = await uploadToCloudinary(
        req.files.banner[0].buffer,
        'event-platform/events/banners'
      );
      bannerUrl = uploadedBanner.url;
      bannerPublicId = uploadedBanner.publicId;
    }

    if (req.files?.logo?.[0]) {
      const uploadedLogo = await uploadToCloudinary(
        req.files.logo[0].buffer,
        'event-platform/events/logos'
      );
      logoUrl = uploadedLogo.url;
      logoPublicId = uploadedLogo.publicId;
    }

    const event = await Event.create({
      organization: req.user._id,
      name,
      description,
      category,
      date,
      startTime,
      endTime,
      mode,
      venue,
      organizer: organizer || {
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
      },
      contact: contact || {
        email: req.user.email,
        phone: req.user.phone,
      },
      bannerUrl,
      bannerPublicId,
      logoUrl,
      logoPublicId,
      videoUrl,
      slug,
      status: 'draft',
    });

    // Auto-create default landing page and registration form so builders always have starter data
    await LandingPage.create(buildDefaultLandingPage(event));
    await RegistrationForm.create({
      event: event._id,
      fields: buildDefaultFormFields(),
    });

    res.status(201).json({
      success: true,
      data: { event },
      message: 'Event created successfully',
    });
  } catch (err) {
    if (bannerPublicId) await deleteFromCloudinary(bannerPublicId);
    if (logoPublicId) await deleteFromCloudinary(logoPublicId);
    throw err;
  }
});

// GET /api/events
const getEvents = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 10 } = req.query;

  const query = { organization: req.user._id };

  if (status && VALID_STATUSES.includes(status)) {
    query.status = status;
  }

  if (search && String(search).trim()) {
    query.name = { $regex: escapeRegex(String(search).trim()), $options: 'i' };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [events, total] = await Promise.all([
    Event.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Event.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      events,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum) || 1,
      },
    },
    message: 'Events fetched successfully',
  });
});

// GET /api/events/:id
const getEventById = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  res.status(200).json({
    success: true,
    data: { event },
    message: 'Event fetched successfully',
  });
});

// PUT /api/events/:id
const updateEvent = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  const nextStart =
    req.body.startTime !== undefined ? req.body.startTime : event.startTime;
  const nextEnd =
    req.body.endTime !== undefined ? req.body.endTime : event.endTime;

  if (nextStart && nextEnd && nextEnd <= nextStart) {
    throw new ApiError(400, 'End time must be later than start time');
  }

  if (req.body.slug !== undefined && req.body.slug !== event.slug) {
    if (event.status !== 'draft') {
      throw new ApiError(400, 'Slug can only be changed while event is in draft');
    }
    event.slug = await generateUniqueSlug(req.body.slug, event._id);
  }

  const updatableFields = [
    'name',
    'description',
    'category',
    'date',
    'startTime',
    'endTime',
    'mode',
    'venue',
    'organizer',
    'contact',
    'videoUrl',
  ];

  for (const field of updatableFields) {
    if (req.body[field] !== undefined) {
      event[field] = req.body[field];
    }
  }

  let oldBannerPublicId = '';
  let oldLogoPublicId = '';

  if (req.files?.banner?.[0]) {
    const uploadedBanner = await uploadToCloudinary(
      req.files.banner[0].buffer,
      'event-platform/events/banners'
    );
    oldBannerPublicId = event.bannerPublicId;
    event.bannerUrl = uploadedBanner.url;
    event.bannerPublicId = uploadedBanner.publicId;
  }

  if (req.files?.logo?.[0]) {
    const uploadedLogo = await uploadToCloudinary(
      req.files.logo[0].buffer,
      'event-platform/events/logos'
    );
    oldLogoPublicId = event.logoPublicId;
    event.logoUrl = uploadedLogo.url;
    event.logoPublicId = uploadedLogo.publicId;
  }

  await event.save();

  if (oldBannerPublicId) await deleteFromCloudinary(oldBannerPublicId);
  if (oldLogoPublicId) await deleteFromCloudinary(oldLogoPublicId);

  res.status(200).json({
    success: true,
    data: { event },
    message: 'Event updated successfully',
  });
});

// PATCH /api/events/:id/publish
const publishEvent = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  if (event.status === 'cancelled') {
    throw new ApiError(400, 'Cancelled events cannot be published');
  }

  const [ticketCount, form] = await Promise.all([
    TicketCategory.countDocuments({ event: event._id }),
    RegistrationForm.findOne({ event: event._id }),
  ]);

  const missing = [];
  if (!event.name) missing.push('event name');
  if (!event.date) missing.push('event date');
  if (ticketCount < 1) missing.push('at least one ticket category');
  if (!form || !form.fields || form.fields.length < 1) {
    missing.push('a registration form');
  }

  if (missing.length > 0) {
    throw new ApiError(
      400,
      `Cannot publish event. Missing: ${missing.join(', ')}`
    );
  }

  event.status = 'published';
  await event.save();

  res.status(200).json({
    success: true,
    data: { event },
    message: 'Event published successfully',
  });
});

// PATCH /api/events/:id/unpublish
const unpublishEvent = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  if (event.status !== 'published') {
    throw new ApiError(400, 'Only published events can be unpublished');
  }

  event.status = 'unpublished';
  await event.save();

  res.status(200).json({
    success: true,
    data: { event },
    message: 'Event unpublished successfully',
  });
});

// PATCH /api/events/:id/close-registrations
const closeRegistrations = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  if (event.status === 'cancelled') {
    throw new ApiError(400, 'Cancelled events cannot be updated');
  }

  event.status = 'closed';
  await event.save();

  res.status(200).json({
    success: true,
    data: { event },
    message: 'Event registrations closed',
  });
});

// PATCH /api/events/:id/cancel
const cancelEvent = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  event.status = 'cancelled';
  await event.save();

  res.status(200).json({
    success: true,
    data: { event },
    message: 'Event cancelled successfully',
  });
});

// DELETE /api/events/:id
const deleteEvent = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  const bannerPublicId = event.bannerPublicId;
  const logoPublicId = event.logoPublicId;

  await Promise.all([
    LandingPage.deleteMany({ event: event._id }),
    RegistrationForm.deleteMany({ event: event._id }),
    TicketCategory.deleteMany({ event: event._id }),
    Registration.deleteMany({ event: event._id }),
    event.deleteOne(),
  ]);

  if (bannerPublicId) await deleteFromCloudinary(bannerPublicId);
  if (logoPublicId) await deleteFromCloudinary(logoPublicId);

  res.status(200).json({
    success: true,
    data: null,
    message: 'Event and related data deleted successfully',
  });
});

module.exports = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  publishEvent,
  unpublishEvent,
  closeRegistrations,
  cancelEvent,
  deleteEvent,
};
