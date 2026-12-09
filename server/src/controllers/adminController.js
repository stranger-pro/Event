const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Organization = require('../models/Organization');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex } = require('../utils/eventHelpers');

function signAdminToken(admin) {
  return jwt.sign({ id: admin._id, role: admin.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// Create admin account from .env on startup if ADMIN_EMAIL and ADMIN_PASSWORD are set
async function ensureAdminAccount() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) return;

  const existing = await Organization.findOne({ email });
  if (!existing) {
    await Organization.create({
      name: 'Platform Admin',
      email,
      phone: '9999999999',
      password,
      description: 'Platform administrator account',
      role: 'admin',
      isActive: true,
    });
    console.log(`Admin account created for: ${email}`);
  } else if (existing.role !== 'admin') {
    existing.role = 'admin';
    await existing.save();
  }
}

// POST /api/admin/login
const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const admin = await Organization.findOne({ email }).select('+password');
  if (!admin || admin.role !== 'admin') {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await admin.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!admin.isActive) {
    throw new ApiError(403, 'Admin account is deactivated');
  }

  const token = signAdminToken(admin);

  res.status(200).json({
    success: true,
    data: {
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    },
    message: 'Admin login successful',
  });
});

// GET /api/admin/stats
const getAdminStats = asyncHandler(async (req, res) => {
  const [
    totalOrganizations,
    activeOrganizations,
    totalEvents,
    publishedEvents,
    totalRegistrations,
  ] = await Promise.all([
    Organization.countDocuments({ role: 'org' }),
    Organization.countDocuments({ role: 'org', isActive: true }),
    Event.countDocuments(),
    Event.countDocuments({ status: 'published', isTakenDown: false }),
    Registration.countDocuments({ status: 'confirmed' }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      totalOrganizations,
      activeOrganizations,
      totalEvents,
      publishedEvents,
      totalRegistrations,
    },
    message: 'Platform stats fetched successfully',
  });
});

// GET /api/admin/organizations
const getOrganizations = asyncHandler(async (req, res) => {
  const { search, page = 1, limit = 20 } = req.query;
  const query = { role: 'org' };

  if (search && String(search).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(search).trim()), 'i');
    query.$or = [{ name: safeRegex }, { email: safeRegex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [organizations, total] = await Promise.all([
    Organization.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Organization.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      organizations,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum) || 1,
      },
    },
    message: 'Organizations fetched successfully',
  });
});

// GET /api/admin/events
const getAdminEvents = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 20 } = req.query;
  const query = {};

  if (status) {
    query.status = status;
  }
  if (search && String(search).trim()) {
    query.name = new RegExp(escapeRegex(String(search).trim()), 'i');
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [events, total] = await Promise.all([
    Event.find(query)
      .populate('organization', 'name email isActive')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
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
    message: 'All events fetched successfully',
  });
});

// PATCH /api/admin/organizations/:id/status
const toggleOrganizationStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'Organization not found');
  }

  const org = await Organization.findOne({ _id: id, role: 'org' });
  if (!org) {
    throw new ApiError(404, 'Organization not found');
  }

  if (typeof req.body?.isActive === 'boolean') {
    org.isActive = req.body.isActive;
  } else {
    org.isActive = !org.isActive;
  }

  await org.save();

  res.status(200).json({
    success: true,
    data: { organization: org },
    message: `Organization ${org.isActive ? 'activated' : 'deactivated'} successfully`,
  });
});

// PATCH /api/admin/events/:id/takedown
const toggleEventTakedown = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'Event not found');
  }

  const event = await Event.findById(id);
  if (!event) {
    throw new ApiError(404, 'Event not found');
  }

  if (typeof req.body?.isTakenDown === 'boolean') {
    event.isTakenDown = req.body.isTakenDown;
  } else {
    event.isTakenDown = !event.isTakenDown;
  }

  await event.save();

  res.status(200).json({
    success: true,
    data: { event },
    message: `Event ${event.isTakenDown ? 'taken down' : 'restored'} successfully`,
  });
});

module.exports = {
  ensureAdminAccount,
  adminLogin,
  getAdminStats,
  getOrganizations,
  getAdminEvents,
  toggleOrganizationStatus,
  toggleEventTakedown,
};
