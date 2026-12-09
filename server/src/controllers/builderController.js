const mongoose = require('mongoose');
const LandingPage = require('../models/LandingPage');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  getOwnedEvent,
  buildDefaultLandingPage,
  buildDefaultFormFields,
} = require('../utils/eventHelpers');
const { uploadToCloudinary } = require('../services/uploadService');
const { sanitizeDeep, stripHtml } = require('../validators/builder.validator');

// GET /api/events/:id/landing-page
const getLandingPage = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  let landingPage = await LandingPage.findOne({ event: event._id });
  if (!landingPage) {
    landingPage = await LandingPage.create(buildDefaultLandingPage(event));
  }

  landingPage.sections.sort((a, b) => a.order - b.order);

  res.status(200).json({
    success: true,
    data: { landingPage },
    message: 'Landing page fetched successfully',
  });
});

// PUT /api/events/:id/landing-page
const updateLandingPage = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  let landingPage = await LandingPage.findOne({ event: event._id });
  if (!landingPage) {
    landingPage = new LandingPage(buildDefaultLandingPage(event));
  }

  const { template, theme, heroHeading, heroSubheading, highlights, sections } =
    req.body;

  if (template !== undefined) landingPage.template = template;
  if (theme !== undefined) {
    landingPage.theme = {
      ...(landingPage.theme?.toObject?.() || landingPage.theme || {}),
      ...theme,
    };
  }
  if (heroHeading !== undefined) {
    landingPage.heroHeading = stripHtml(heroHeading);
  }
  if (heroSubheading !== undefined) {
    landingPage.heroSubheading = stripHtml(heroSubheading);
  }
  if (highlights !== undefined) {
    landingPage.highlights = highlights.map((item) => stripHtml(item));
  }
  if (sections !== undefined) {
    landingPage.sections = sections
      .map((sec, idx) => ({
        id: sec.id,
        type: sec.type,
        title: stripHtml(sec.title || ''),
        enabled: sec.enabled !== undefined ? sec.enabled : true,
        order: sec.order !== undefined ? sec.order : idx,
        content: sanitizeDeep(sec.content || {}),
      }))
      .sort((a, b) => a.order - b.order);
  }

  await landingPage.save();

  res.status(200).json({
    success: true,
    data: { landingPage },
    message: 'Landing page saved successfully',
  });
});

// POST /api/events/:id/landing-page/upload
const uploadLandingImage = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  if (!req.file) {
    throw new ApiError(400, 'Please upload an image file (field name: image)');
  }

  const uploaded = await uploadToCloudinary(
    req.file.buffer,
    `event-platform/events/${event._id}/landing`
  );

  res.status(200).json({
    success: true,
    data: {
      url: uploaded.url,
      publicId: uploaded.publicId,
    },
    message: 'Image uploaded successfully',
  });
});

// GET /api/events/:id/form
const getForm = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  let form = await RegistrationForm.findOne({ event: event._id });
  if (!form) {
    form = await RegistrationForm.create({
      event: event._id,
      fields: buildDefaultFormFields(),
    });
  }

  form.fields.sort((a, b) => a.order - b.order);

  res.status(200).json({
    success: true,
    data: { form },
    message: 'Registration form fetched successfully',
  });
});

// PUT /api/events/:id/form
const updateForm = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  let form = await RegistrationForm.findOne({ event: event._id });
  if (!form) {
    form = new RegistrationForm({ event: event._id, fields: [] });
  }

  form.fields = req.body.fields
    .map((field, idx) => ({
      key: field.key,
      label: stripHtml(field.label),
      type: field.type,
      required: Boolean(field.required),
      placeholder: stripHtml(field.placeholder || ''),
      options: (field.options || []).map((opt) => stripHtml(opt)),
      validation: field.validation || {},
      order: field.order !== undefined ? field.order : idx,
      isDefault: Boolean(field.isDefault),
    }))
    .sort((a, b) => a.order - b.order);

  await form.save();

  res.status(200).json({
    success: true,
    data: { form },
    message: 'Registration form saved successfully',
  });
});

// Helper: compute total quantity across ticket categories for an event
async function getTotalTicketQuantity(eventId, excludeTicketId = null) {
  const query = { event: eventId };
  if (excludeTicketId) {
    query._id = { $ne: excludeTicketId };
  }
  const tickets = await TicketCategory.find(query).select('quantity').lean();
  return tickets.reduce((sum, item) => sum + item.quantity, 0);
}

// GET /api/events/:id/tickets
const getTickets = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  const tickets = await TicketCategory.find({ event: event._id }).sort({
    order: 1,
    createdAt: 1,
  });

  res.status(200).json({
    success: true,
    data: { tickets },
    message: 'Ticket categories fetched successfully',
  });
});

// POST /api/events/:id/tickets
const createTicket = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);
  const { name, description, quantity, order } = req.body;

  if (event.maxRegistrations) {
    const existingTotal = await getTotalTicketQuantity(event._id);
    if (existingTotal + quantity > event.maxRegistrations) {
      throw new ApiError(
        400,
        `Total ticket quantity (${existingTotal + quantity}) cannot exceed event maxRegistrations (${event.maxRegistrations})`
      );
    }
  }

  const ticket = await TicketCategory.create({
    event: event._id,
    name: stripHtml(name),
    description: stripHtml(description || ''),
    quantity,
    order,
  });

  res.status(201).json({
    success: true,
    data: { ticket },
    message: 'Ticket category created successfully',
  });
});

// PUT /api/events/:id/tickets/:ticketId
const updateTicket = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);
  const { ticketId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(ticketId)) {
    throw new ApiError(404, 'Ticket category not found');
  }

  const ticket = await TicketCategory.findOne({
    _id: ticketId,
    event: event._id,
  });

  if (!ticket) {
    throw new ApiError(404, 'Ticket category not found');
  }

  const { name, description, quantity, order } = req.body;

  if (quantity !== undefined) {
    if (quantity < ticket.registeredCount) {
      throw new ApiError(
        400,
        `Ticket quantity cannot be less than already registered count (${ticket.registeredCount})`
      );
    }

    if (event.maxRegistrations) {
      const otherTotal = await getTotalTicketQuantity(event._id, ticket._id);
      if (otherTotal + quantity > event.maxRegistrations) {
        throw new ApiError(
          400,
          `Total ticket quantity (${otherTotal + quantity}) cannot exceed event maxRegistrations (${event.maxRegistrations})`
        );
      }
    }

    ticket.quantity = quantity;
  }

  if (name !== undefined) ticket.name = stripHtml(name);
  if (description !== undefined) ticket.description = stripHtml(description);
  if (order !== undefined) ticket.order = order;

  await ticket.save();

  res.status(200).json({
    success: true,
    data: { ticket },
    message: 'Ticket category updated successfully',
  });
});

// DELETE /api/events/:id/tickets/:ticketId
const deleteTicket = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);
  const { ticketId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(ticketId)) {
    throw new ApiError(404, 'Ticket category not found');
  }

  const ticket = await TicketCategory.findOne({
    _id: ticketId,
    event: event._id,
  });

  if (!ticket) {
    throw new ApiError(404, 'Ticket category not found');
  }

  const hasRegistrations =
    ticket.registeredCount > 0 ||
    (await Registration.exists({ ticketCategory: ticket._id }));

  if (hasRegistrations) {
    throw new ApiError(
      400,
      'Cannot delete a ticket category that already has registrations'
    );
  }

  await ticket.deleteOne();

  res.status(200).json({
    success: true,
    data: null,
    message: 'Ticket category deleted successfully',
  });
});

// PUT /api/events/:id/registration-settings
const updateRegistrationSettings = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  const nextStart =
    req.body.registrationStart !== undefined
      ? req.body.registrationStart
      : event.registrationStart;
  const nextEnd =
    req.body.registrationEnd !== undefined
      ? req.body.registrationEnd
      : event.registrationEnd;
  const nextMax =
    req.body.maxRegistrations !== undefined
      ? req.body.maxRegistrations
      : event.maxRegistrations;

  if (nextStart && nextEnd && nextStart >= nextEnd) {
    throw new ApiError(
      400,
      'Registration start date must be before registration end date'
    );
  }

  if (nextEnd && event.date) {
    const eventDayEnd = new Date(event.date);
    eventDayEnd.setUTCHours(23, 59, 59, 999);
    if (nextEnd > eventDayEnd) {
      throw new ApiError(
        400,
        'Registration end date must be on or before the event date'
      );
    }
  }

  if (nextMax !== null && nextMax !== undefined) {
    if (nextMax < event.registrationCount) {
      throw new ApiError(
        400,
        `Max registrations cannot be less than current registration count (${event.registrationCount})`
      );
    }

    const totalTicketQty = await getTotalTicketQuantity(event._id);
    if (totalTicketQty > nextMax) {
      throw new ApiError(
        400,
        `Max registrations (${nextMax}) cannot be less than total ticket quantities (${totalTicketQty})`
      );
    }
  }

  event.registrationStart = nextStart;
  event.registrationEnd = nextEnd;
  event.maxRegistrations = nextMax;

  await event.save();

  res.status(200).json({
    success: true,
    data: { event },
    message: 'Registration settings updated successfully',
  });
});

module.exports = {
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
};
