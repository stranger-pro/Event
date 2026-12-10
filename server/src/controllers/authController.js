const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require('../services/uploadService');

function signToken(org) {
  return jwt.sign({ id: org._id, role: org.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function formatOrg(org) {
  return {
    id: org._id,
    name: org.name,
    email: org.email,
    phone: org.phone,
    description: org.description,
    logoUrl: org.logoUrl,
    role: org.role,
    isActive: org.isActive,
    createdAt: org.createdAt,
  };
}

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, description, role } = req.body;

  if (!name || !email || !phone || !password || !role) {
    throw new ApiError(400, 'All fields are required');
  }


  const existingOrg = await Organization.findOne({ email });
  if (existingOrg) {
    throw new ApiError(409, 'Email is already registered');
  }

  if (phone.length != 10) {
    throw new ApiError(400, 'Phone Number Must Be 10 Digits');
  }

  let logoUrl = '';
  let logoPublicId = '';

  if (req.file) {
    const uploaded = await uploadToCloudinary(
      req.file.buffer,
      'event-platform/logos'
    );
    logoUrl = uploaded.url;
    logoPublicId = uploaded.publicId;
  }



  let org;
  try {
    org = await Organization.create({
      name,
      email,
      phone,
      password,
      role,
      description,
      logoUrl,
      logoPublicId,
    });
  } catch (err) {
    if (logoPublicId) {
      await deleteFromCloudinary(logoPublicId);
    }
    throw err;
  }

  const token = signToken(org);

  res.status(201).json({
    success: true,
    data: {
      token,
      organization: formatOrg(org),
    },
    message: 'Organization registered successfully',
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const org = await Organization.findOne({ email }).select('+password');
  if (!org) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isPasswordValid = await org.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!org.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact support.');
  }

  const token = signToken(org);

  res.status(200).json({
    success: true,
    data: {
      token,
      organization: formatOrg(org),
    },
    message: 'Login successful',
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      organization: formatOrg(req.user),
    },
    message: 'Profile fetched successfully',
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: null,
    message: 'Logged out successfully',
  });
});

// PUT /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const org = await Organization.findById(req.user._id);
  if (!org) {
    throw new ApiError(404, 'Organization not found');
  }

  const { name, phone, description } = req.body;
  if (name !== undefined) org.name = name;
  if (phone !== undefined) org.phone = phone;
  if (description !== undefined) org.description = description;

  if (req.file) {
    const uploaded = await uploadToCloudinary(
      req.file.buffer,
      'event-platform/logos'
    );
    const oldPublicId = org.logoPublicId;
    org.logoUrl = uploaded.url;
    org.logoPublicId = uploaded.publicId;
    await org.save();

    if (oldPublicId) {
      await deleteFromCloudinary(oldPublicId);
    }
  } else {
    await org.save();
  }

  res.status(200).json({
    success: true,
    data: {
      organization: formatOrg(org),
    },
    message: 'Profile updated successfully',
  });
});

module.exports = {
  register,
  login,
  getMe,
  logout,
  updateProfile,
};
