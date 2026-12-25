const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { rateLimit } = require('express-rate-limit');
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { success: false, message: 'Too many login attempts. Please try again later.' }
});

router.get('/setup-status', authController.setupStatus);
router.post('/setup', authController.setupAdmin);
router.post('/login', loginLimiter, authController.login);
router.post('/register', requireAuth, requireAdmin, authController.register);
router.get('/me', requireAuth, authController.me);
router.get('/users', requireAuth, requireAdmin, authController.getAllUsers);
router.put('/users/:id', requireAuth, requireAdmin, authController.updateUser);
router.delete('/users/:id', requireAuth, requireAdmin, authController.deleteUser);

module.exports = router;

