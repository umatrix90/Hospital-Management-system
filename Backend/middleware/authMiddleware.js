const db = require('../database/db');

async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    // If no auth header, check for x-user-id header
    const userId = req.headers['x-user-id'];
    if (userId) {
      const user = await db.getById('users', userId);
      if (user) {
        req.user = user;
        return next();
      }
    }
    // Allow public access or proceed as guest if endpoint does not strictly require auth
    return next();
  }

  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;
  try {
    // In our lightweight implementation, token can be userId or base64 user info
    let user = await db.getById('users', token);
    if (!user) {
      // Try decode base64
      try {
        const decoded = Buffer.from(token, 'base64').toString('utf8');
        const parsed = JSON.parse(decoded);
        user = await db.getById('users', parsed.userId || parsed.id);
      } catch (e) {
        // Not a base64 json token
      }
    }

    if (user) {
      req.user = user;
    }
  } catch (err) {
    console.error('[AuthMiddleware] Error parsing token:', err.message);
  }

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

