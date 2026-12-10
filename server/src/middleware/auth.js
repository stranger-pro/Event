const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Verify Bearer JWT and attach the logged-in organization to req.user
const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Not authorized, token missing');
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    throw new ApiError(401, 'Not authorized, token missing');
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const org = await Organization.findById(decoded.id);

  if (!org) {
    throw new ApiError(401, 'Not authorized, account not found');
  }

  if (!org.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact support.');
  }

  req.user = org;
  next();
});

// Allow only users with one of the specified roles (e.g. 'admin')
function restrictTo(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action')
      );
    }
    next();
  };
}

// Attach req.user if a valid Bearer token is present, otherwise continue as guest
async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const org = await Organization.findById(decoded.id);
    if (org && org.isActive) {
      req.user = org;
    }
  } catch {
    // Ignore invalid/expired token on public read routes
  }

  next();
}

module.exports = {
  protect,
  optionalAuth,
  restrictTo,
};
