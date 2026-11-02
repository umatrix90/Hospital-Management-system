const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

router.get('/dashboard', reportController.getDashboardSummary);
router.get('/revenue', reportController.getRevenueReport);
router.get('/appointments', reportController.getAppointmentReport);
router.get('/occupancy', reportController.getOccupancyReport);

module.exports = router;

