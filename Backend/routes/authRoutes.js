const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.post('/login', authController.login);
router.post('/register', authController.register);
router.get('/me', requireAuth, authController.me);
router.get('/users', requireAuth, requireAdmin, authController.getAllUsers);

module.exports = router;

