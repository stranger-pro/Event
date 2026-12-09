const mongoose = require('mongoose');
const Registration = require('../models/Registration');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getOwnedEvent, escapeRegex } = require('../utils/eventHelpers');
const { buildParticipantsCsv } = require('../utils/csv');

// Build reusable MongoDB query for participant listing and CSV export
function buildParticipantFilter(eventId, queryParams) {
  const { search, ticket, from, to } = queryParams;
  const filter = { event: eventId };

  if (search && String(search).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [
      { name: safeRegex },
      { email: safeRegex },
      { phone: safeRegex },
      { registrationId: safeRegex },
    ];
  }

  if (ticket && mongoose.Types.ObjectId.isValid(ticket)) {
    filter.ticketCategory = ticket;
  }

  if (from || to) {
    filter.createdAt = {};
    if (from && !Number.isNaN(Date.parse(from))) {
      filter.createdAt.$gte = new Date(from);
    }
    if (to && !Number.isNaN(Date.parse(to))) {
      const toDate = new Date(to);
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(to).trim())) {
        toDate.setUTCHours(23, 59, 59, 999);
      }
      filter.createdAt.$lte = toDate;
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  return filter;
}

// GET /api/events/:id/stats
const getEventStats = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);

  const [tickets, totalRegistrations, registrationsOverTime] = await Promise.all([
    TicketCategory.find({ event: event._id }).sort({ order: 1, createdAt: 1 }),
    Registration.countDocuments({ event: event._id, status: 'confirmed' }),
    Registration.aggregate([
      { $match: { event: event._id, status: 'confirmed' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1 } },
    ]),
  ]);

  const totalTicketCapacity = tickets.reduce((sum, t) => sum + t.quantity, 0);
  const categories = tickets.map((t) => ({
    id: t._id,
    name: t.name,
    quantity: t.quantity,
    registeredCount: t.registeredCount,
    remaining: Math.max(0, t.quantity - t.registeredCount),
  }));

  const overallCapacity = event.maxRegistrations || totalTicketCapacity;
  const seatsRemaining = Math.max(0, overallCapacity - totalRegistrations);

  res.status(200).json({
    success: true,
    data: {
      totalRegistrations,
      maxRegistrations: event.maxRegistrations,
      totalTicketCapacity,
      seatsRemaining,
      categories,
      registrationsOverTime,
    },
    message: 'Event stats fetched successfully',
  });
});

// GET /api/events/:id/participants
const getParticipants = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);
  const filter = buildParticipantFilter(event._id, req.query);

  const pageNum = Math.max(1, Number(req.query.page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [participants, total] = await Promise.all([
    Registration.find(filter)
      .populate('ticketCategory', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Registration.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      participants,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum) || 1,
      },
    },
    message: 'Participants fetched successfully',
  });
});

// GET /api/events/:id/participants/export
const exportParticipantsCsv = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);
  const filter = buildParticipantFilter(event._id, req.query);

  const [registrations, form] = await Promise.all([
    Registration.find(filter)
      .populate('ticketCategory', 'name')
      .sort({ createdAt: -1 })
      .lean(),
    RegistrationForm.findOne({ event: event._id }).lean(),
  ]);

  const formFields = (form?.fields || []).slice().sort((a, b) => a.order - b.order);
  const csvContent = buildParticipantsCsv(registrations, formFields);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${event.slug}-participants.csv"`
  );
  res.status(200).send(csvContent);
});

// GET /api/events/:id/participants/:regId
const getParticipantById = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req);
  const { regId } = req.params;

  const query = mongoose.Types.ObjectId.isValid(regId)
    ? { _id: regId, event: event._id }
    : { registrationId: String(regId).trim().toUpperCase(), event: event._id };

  const participant = await Registration.findOne(query).populate(
    'ticketCategory',
    'name description'
  );

  if (!participant) {
    throw new ApiError(404, 'Participant not found');
  }

  res.status(200).json({
    success: true,
    data: { participant },
    message: 'Participant fetched successfully',
  });
});

module.exports = {
  getEventStats,
  getParticipants,
  getParticipantById,
  exportParticipantsCsv,
};
