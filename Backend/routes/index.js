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
const { requireAuth, requireAdmin, requireStaff } = require('../middleware/authMiddleware');

// API Health Check
router.get('/health', async (req, res) => {
  try {
    await db.pool.query('SELECT 1');
    res.json({
      status: 'ok',
      database: 'connected',
      system: 'MediCare HMS Backend API',
      version: '1.0.0',
      uptime: Math.floor(process.uptime()) + 's',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('[Health] Database check failed:', error.message);
    res.status(503).json({
      status: 'error',
      database: 'unavailable',
      system: 'MediCare HMS Backend API',
      timestamp: new Date().toISOString()
    });
  }
});

// Mount Routes
router.use('/auth', authRoutes);
router.use(requireAuth, requireStaff);
router.use('/patients', patientRoutes);
router.use('/doctors', doctorRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/prescriptions', prescriptionRoutes);
router.use('/labs', labRoutes);
router.use('/wards', wardRoutes);
router.use('/billing', billingRoutes);
router.use('/reports', reportRoutes);
router.use('/settings', requireAdmin, settingsRoutes);
router.use('/activity', activityRoutes);
router.use('/ai', aiRoutes);
router.use('/sync', syncRoutes);

module.exports = router;

