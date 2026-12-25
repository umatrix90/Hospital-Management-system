const express = require('express');
const router = express.Router();
const syncController = require('../controllers/syncController');
const { requireAdmin } = require('../middleware/authMiddleware');

router.get('/', syncController.syncAll);
router.post('/', requireAdmin, syncController.pushSync);
router.get('/backup', requireAdmin, syncController.backup);
router.post('/restore', requireAdmin, syncController.restore);
router.post('/reset', requireAdmin, syncController.resetDatabase);

module.exports = router;

