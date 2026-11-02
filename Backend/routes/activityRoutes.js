const express = require('express');
const router = express.Router();
const activityController = require('../controllers/activityController');

router.get('/', activityController.getAll);
router.post('/', activityController.create);

module.exports = router;

