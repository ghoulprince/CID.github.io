const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');

const authenticate = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'No authentication token provided'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    req.userId = decoded.id;
    req.userRole = decoded.role;

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token Expired',
        message: 'Your session has expired. Please log in again.'
      });
    }
    logger.error('Authentication error:', error);
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or expired token'
    });
  }
};

const authorize = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'User not authenticated'
      });
    }

    if (!allowedRoles.includes(req.userRole)) {
      logger.warn(`Access denied for user ${req.userId} with role ${req.userRole}`);
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to access this resource'
      });
    }

    next();
  };
};

const authorizeMinimumLevel = (minimumRole) => {
  return (req, res, next) => {
    const { PERMISSION_LEVELS } = require('../config/constants');
    
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'User not authenticated'
      });
    }

    const userLevel = PERMISSION_LEVELS[req.userRole] || 0;
    const requiredLevel = PERMISSION_LEVELS[minimumRole] || 0;

    if (userLevel < requiredLevel) {
      logger.warn(`Insufficient permission level for user ${req.userId}`);
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Your role does not have sufficient permissions'
      });
    }

    next();
  };
};

const optionalAuth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
      req.userId = decoded.id;
      req.userRole = decoded.role;
    }
  } catch (error) {
    // Optional auth, so we don't fail
    logger.debug('Optional auth failed, continuing as unauthenticated');
  }

  next();
};

module.exports = {
  authenticate,
  authorize,
  authorizeMinimumLevel,
  optionalAuth
};
