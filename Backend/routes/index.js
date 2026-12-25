const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const patientRoutes = require('./patientRoutes');
const doctorRoutes = require('./doctorRoutes');
const appointmentRoutes = require('./appointmentRoutes');
const prescriptionRoutes = require('./prescriptionRoutes');
const labRoutes = require('./labRoutes');
const wardRoutes = require('./wardRoutes');
const billingRoutes = require('./billingRoutes');
const reportRoutes = require('./reportRoutes');
const settingsRoutes = require('./settingsRoutes');
const activityRoutes = require('./activityRoutes');
const aiRoutes = require('./aiRoutes');
const syncRoutes = require('./syncRoutes');
const db = require('../database/db');

// API Health Check
router.get('/health', async (req, res) => {
  await db.pool.query('SELECT 1');
  res.json({
    status: 'ok',
    system: 'MediCare HMS Backend API',
    version: '1.0.0',
    uptime: Math.floor(process.uptime()) + 's',
    timestamp: new Date().toISOString()
  });
});

// Mount Routes
router.use('/auth', authRoutes);
router.use('/patients', patientRoutes);
router.use('/doctors', doctorRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/prescriptions', prescriptionRoutes);
router.use('/labs', labRoutes);
router.use('/wards', wardRoutes);
router.use('/billing', billingRoutes);
router.use('/reports', reportRoutes);
router.use('/settings', settingsRoutes);
router.use('/activity', activityRoutes);
router.use('/ai', aiRoutes);
router.use('/sync', syncRoutes);

module.exports = router;

