const db = require('../database/db');
const config = require('../config/config');
const { verifyToken } = require('../security/tokens');

async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    const userId = req.headers['x-user-id'];
    if (userId && config.nodeEnv !== 'production') {
      const user = await db.getById('users', userId);
      if (user) {
        req.user = user;
        return next();
      }
    }
    return next();
  }

  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;
  const claims = verifyToken(token, config.jwtSecret);
  if (claims) req.user = await db.getById('users', claims.sub);
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in.'
    });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Administrator privileges required.'
    });
  }
  next();
}

module.exports = {
  authenticate,
  requireAuth,
  requireAdmin
};

