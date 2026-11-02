const express = require('express');
const router = express.Router();
const syncController = require('../controllers/syncController');

router.get('/', syncController.syncAll);
router.post('/', syncController.pushSync);
router.get('/backup', syncController.backup);
router.post('/restore', syncController.restore);
router.post('/reset', syncController.resetDatabase);

module.exports = router;

