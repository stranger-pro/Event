const mongoose = require('mongoose');
const { z } = require('zod');
const Organization = require('../models/Organization');
const Event = require('../models/Event');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const { generateRegistrationId } = require('../utils/regId');
const { sendConfirmation } = require('./emailService');
const { sanitizeDeep } = require('../validators/builder.validator');

const phoneRegex = /^[0-9+\-\s()]{7,20}$/;

// Compute live registration state for the public event page
function computeRegistrationState(event, tickets = [], now = new Date()) {
  if (!event || event.status !== 'published' || event.isTakenDown) {
    return 'closed';
  }
  if (event.registrationStart && now < new Date(event.registrationStart)) {
    return 'not_started';
  }
  if (event.registrationEnd && now > new Date(event.registrationEnd)) {
    return 'closed';
  }
  if (
    event.maxRegistrations &&
    event.registrationCount >= event.maxRegistrations
  ) {
    return 'sold_out';
  }
  if (tickets.length > 0) {
    const anySeatLeft = tickets.some((t) => t.quantity - t.registeredCount > 0);
    if (!anySeatLeft) {
      return 'sold_out';
    }
  }
  return 'open';
}

// Build a dynamic Zod schema from the event's configured form fields
function buildDynamicDataSchema(fields = []) {
  const shape = {};

  for (const field of fields) {
    const label = field.label || field.key;
    const rules = field.validation || {};
    let schema;

    if (field.type === 'number') {
      let numSchema = z.coerce.number({ error: `${label} must be a number` });
      if (rules.min !== undefined) {
        numSchema = numSchema.min(rules.min, `${label} must be at least ${rules.min}`);
      }
      if (rules.max !== undefined) {
        numSchema = numSchema.max(rules.max, `${label} must be at most ${rules.max}`);
      }

      schema = field.required
        ? z.preprocess((val) => {
          if (val === '' || val === null || val === undefined) return undefined;
          return val;
        }, numSchema)
        : z.preprocess(
          (val) => (val === '' || val === null ? undefined : val),
          numSchema.optional()
        );
    } else if (field.type === 'checkbox') {
      let arrSchema = z
        .array(z.string().trim(), { error: `${label} must be a list of choices` })
        .refine(
          (items) => items.every((item) => (field.options || []).includes(item)),
          { message: `Invalid option selected for ${label}` }
        );

      if (field.required) {
        arrSchema = arrSchema.min(1, `Please select at least one option for ${label}`);
        schema = arrSchema;
      } else {
        schema = arrSchema.optional().default([]);
      }
    } else {
      let strSchema = z.string({ error: `${label} must be text` }).trim();

      if (field.required) {
        strSchema = strSchema.min(1, `${label} is required`);
      }

      if (field.type === 'email') {
        strSchema = strSchema
          .toLowerCase()
          .email(`Please enter a valid email for ${label}`);
      } else if (field.type === 'phone') {
        strSchema = strSchema.regex(
          phoneRegex,
          `Please enter a valid phone number for ${label}`
        );
      } else if (field.type === 'date') {
        strSchema = strSchema.refine(
          (val) => !Number.isNaN(Date.parse(val)),
          { message: `Please enter a valid date for ${label}` }
        );
      } else if (field.type === 'dropdown' || field.type === 'radio') {
        strSchema = strSchema.refine(
          (val) => (field.options || []).includes(val),
          { message: `Please select a valid option for ${label}` }
        );
      } else {
        if (rules.minLength !== undefined) {
          strSchema = strSchema.min(
            rules.minLength,
            `${label} must be at least ${rules.minLength} characters`
          );
        }
        if (rules.maxLength !== undefined) {
          strSchema = strSchema.max(
            rules.maxLength,
            `${label} must be at most ${rules.maxLength} characters`
          );
        }
      }

      if (field.required) {
        schema = strSchema;
      } else {
        schema = z.preprocess(
          (val) => (val === '' || val === null ? undefined : val),
          strSchema.optional()
        );
      }
    }

    shape[field.key] = schema;
  }

  return z.object(shape);
}

// Roll back seat counters if registration insert fails
async function rollbackCounters(ticketId, eventId) {
  await Promise.all([
    TicketCategory.updateOne(
      { _id: ticketId, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } }
    ),
    Event.updateOne(
      { _id: eventId, registrationCount: { $gt: 0 } },
      { $inc: { registrationCount: -1 } }
    ),
  ]);
}

// Register a participant safely with validation, atomic seat locking, and email
async function registerParticipant(slug, payload, userId = null) {
  const { ticketCategoryId, data } = payload || {};

  if (!ticketCategoryId || !mongoose.Types.ObjectId.isValid(ticketCategoryId)) {
    throw new ApiError(400, 'Please select a valid ticket category');
  }

  const event = await Event.findOne({
    slug: String(slug).toLowerCase().trim(),
    status: 'published',
    isTakenDown: false,
  });

  if (!event) {
    throw new ApiError(404, 'Event not found or not available');
  }

  const org = await Organization.findById(event.organization).select('isActive').lean();
  if (!org || !org.isActive) {
    throw new ApiError(404, 'Event not found or not available');
  }

  const now = new Date();
  if (event.registrationStart && now < event.registrationStart) {
    throw new ApiError(400, 'Registrations have not started yet');
  }
  if (event.registrationEnd && now > event.registrationEnd) {
    throw new ApiError(400, 'Registrations are closed');
  }

  const ticketCategory = await TicketCategory.findOne({
    _id: ticketCategoryId,
    event: event._id,
  });

  if (!ticketCategory) {
    throw new ApiError(400, 'Ticket category does not belong to this event');
  }

  // Validate submitted answers against the event's dynamic form fields
  const form = await RegistrationForm.findOne({ event: event._id }).lean();
  const dynamicSchema = buildDynamicDataSchema(form?.fields || []);
  const parsed = dynamicSchema.safeParse(data && typeof data === 'object' ? data : {});

  if (!parsed.success) {
    const errors = (parsed.error.issues || []).map((issue) => ({
      field: Array.isArray(issue.path) ? issue.path.join('.') : String(issue.path || ''),
      message: issue.message,
    }));
    throw new ApiError(400, 'Validation failed', errors);
  }

  const cleanData = sanitizeDeep(parsed.data);
  const email = String(cleanData.email || '').toLowerCase().trim();
  const name = String(cleanData.full_name || cleanData.name || '').trim();
  const phone = String(cleanData.phone || '').trim();

  // Friendly pre-check for duplicate registration in the same event
  const duplicateQuery = userId
    ? { event: event._id, status: 'confirmed', $or: [{ email }, { user: userId }] }
    : { event: event._id, email };
  const existing = await Registration.findOne(duplicateQuery)
    .select('_id')
    .lean();
  if (existing) {
    throw new ApiError(409, 'You have already registered for this event');
  }

  // Step A: Atomically reserve one seat in the chosen ticket category
  const reservedTicket = await TicketCategory.findOneAndUpdate(
    {
      _id: ticketCategory._id,
      event: event._id,
      $expr: { $lt: ['$registeredCount', '$quantity'] },
    },
    { $inc: { registeredCount: 1 } },
    { new: true }
  );

  if (!reservedTicket) {
    throw new ApiError(400, 'Selected ticket category is sold out');
  }

  // Step B: Atomically reserve one seat on the event counter
  const eventFilter = event.maxRegistrations
    ? {
      _id: event._id,
      $expr: { $lt: ['$registrationCount', '$maxRegistrations'] },
    }
    : { _id: event._id };

  const reservedEvent = await Event.findOneAndUpdate(
    eventFilter,
    { $inc: { registrationCount: 1 } },
    { new: true }
  );

  if (!reservedEvent) {
    await TicketCategory.updateOne(
      { _id: ticketCategory._id, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } }
    );
    throw new ApiError(400, 'Event is sold out');
  }

  // Step C: Create registration with collision retry on registrationId and rollback on failure
  let registration = null;
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const registrationId = generateRegistrationId(event.name);
    try {
      registration = await Registration.create({
        event: event._id,
        user: userId,
        ticketCategory: ticketCategory._id,
        registrationId,
        data: cleanData,
        name,
        email,
        phone,
        status: 'confirmed',
        emailSent: false,
      });
      break;
    } catch (err) {
      const isRegIdCollision =
        err.code === 11000 &&
        (err.keyPattern?.registrationId || err.keyValue?.registrationId);

      if (isRegIdCollision && attempt < maxAttempts) {
        continue;
      }

      await rollbackCounters(ticketCategory._id, event._id);

      if (err.code === 11000) {
        throw new ApiError(409, 'This email is already registered for this event');
      }

      throw err;
    }
  }

  // Step D: Send confirmation email (never fail registration if email fails)
  const emailSent = await sendConfirmation({
    to: email,
    participantName: name,
    event,
    ticketName: ticketCategory.name,
    registrationId: registration.registrationId,
  });

  if (emailSent) {
    registration.emailSent = true;
    await Registration.updateOne(
      { _id: registration._id },
      { emailSent: true }
    );
  }

  return {
    registration: {
      id: registration._id,
      registrationId: registration.registrationId,
      name: registration.name,
      email: registration.email,
      phone: registration.phone,
      status: registration.status,
      emailSent: registration.emailSent,
      createdAt: registration.createdAt,
      ticketCategory: {
        id: ticketCategory._id,
        name: ticketCategory.name,
      },
      event: {
        id: event._id,
        name: event.name,
        slug: event.slug,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        mode: event.mode,
        venue: event.venue,
      },
    },
  };
}

module.exports = {
  computeRegistrationState,
  buildDynamicDataSchema,
  registerParticipant,
};
