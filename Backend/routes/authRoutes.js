const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.get('/setup-status', authController.setupStatus);
router.post('/setup', authController.setupAdmin);
router.post('/login', authController.login);
router.post('/register', authController.register);
router.get('/me', requireAuth, authController.me);
router.get('/users', requireAuth, requireAdmin, authController.getAllUsers);
router.put('/users/:id', requireAuth, requireAdmin, authController.updateUser);
router.delete('/users/:id', requireAuth, requireAdmin, authController.deleteUser);

module.exports = router;

