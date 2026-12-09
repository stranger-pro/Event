const Event = require('../models/Event');
const Registration = require('../models/Registration');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/dashboard/stats
const getStats = asyncHandler(async (req, res) => {
  const orgId = req.user._id;

  const orgEvents = await Event.find({ organization: orgId }).select('_id status isTakenDown');
  const eventIds = orgEvents.map((ev) => ev._id);

  const totalEvents = orgEvents.length;
  const activeEvents = orgEvents.filter(
    (ev) => ev.status === 'published' && !ev.isTakenDown
  ).length;

  const totalRegistrations =
    eventIds.length > 0
      ? await Registration.countDocuments({
          event: { $in: eventIds },
          status: 'confirmed',
        })
      : 0;

  res.status(200).json({
    success: true,
    data: {
      totalEvents,
      activeEvents,
      totalRegistrations,
    },
    message: 'Dashboard stats fetched successfully',
  });
});

// GET /api/dashboard/events
const getDashboardEvents = asyncHandler(async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const events = await Event.find({ organization: req.user._id }).sort({ date: 1 });

  const upcoming = [];
  const past = [];

  for (const event of events) {
    if (!event.date || event.date >= startOfToday) {
      upcoming.push(event);
    } else {
      past.push(event);
    }
  }

  // Show most recent past events first
  past.reverse();

  res.status(200).json({
    success: true,
    data: {
      upcoming,
      past,
    },
    message: 'Dashboard events fetched successfully',
  });
});

// GET /api/dashboard/recent-registrations
const getRecentRegistrations = asyncHandler(async (req, res) => {
  const eventIds = await Event.find({ organization: req.user._id }).distinct('_id');

  const registrations =
    eventIds.length > 0
      ? await Registration.find({ event: { $in: eventIds } })
          .sort({ createdAt: -1 })
          .limit(10)
          .populate('event', 'name slug')
          .populate('ticketCategory', 'name')
      : [];

  res.status(200).json({
    success: true,
    data: {
      registrations,
    },
    message: 'Recent registrations fetched successfully',
  });
});

module.exports = {
  getStats,
  getDashboardEvents,
  getRecentRegistrations,
};
