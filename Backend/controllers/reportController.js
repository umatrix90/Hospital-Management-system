const db = require('../database/db');

exports.getDashboardSummary = (req, res) => {
  const patients = db.getAll('patients');
  const doctors = db.getAll('doctors');
  const appointments = db.getAll('appointments');
  const wards = db.getAll('wards');
  const billing = db.getAll('billing');
  const activity = db.getAll('activity');

  const today = new Date().toISOString().split('T')[0];

  const totalPatients = patients.length;
  const activeDoctors = doctors.filter(d => d.status === 'active').length;
  const appointmentsToday = appointments.filter(a => a.date === today).length;
  const totalBeds = wards.length;
  const occupiedBeds = wards.filter(w => w.status === 'occupied').length;
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const totalRevenue = billing
    .filter(b => b.status === 'paid')
    .reduce((sum, b) => sum + (Number(b.total) || 0), 0);

  const pendingRevenue = billing
    .filter(b => b.status === 'pending')
    .reduce((sum, b) => sum + (Number(b.total) || 0), 0);

  // Recent 10 activities
  const recentActivities = [...activity]
    .sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0))
    .slice(0, 10);

  res.json({
    success: true,
    data: {
      stats: {
        totalPatients,
        activeDoctors,
        appointmentsToday,
        occupancyRate,
        totalBeds,
        occupiedBeds,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        pendingRevenue: Math.round(pendingRevenue * 100) / 100
      },
      recentActivities
    }
  });
};

exports.getRevenueReport = (req, res) => {
  const billing = db.getAll('billing');

  // Breakdown by payment method
  const byMethod = {};
  billing.filter(b => b.status === 'paid').forEach(b => {
    const m = b.paymentMethod || 'Other';
    byMethod[m] = (byMethod[m] || 0) + Number(b.total || 0);
  });

  // Breakdown by month (last 6 months)
  const monthly = {};
  billing.filter(b => b.status === 'paid').forEach(b => {
    const month = (b.date || '').substring(0, 7) || 'Unknown';
    monthly[month] = (monthly[month] || 0) + Number(b.total || 0);
  });

  res.json({
    success: true,
    data: {
      byPaymentMethod: byMethod,
      monthlyRevenue: monthly
    }
  });
};

exports.getAppointmentReport = (req, res) => {
  const appointments = db.getAll('appointments');

  const byStatus = {
    scheduled: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0
  };

  const bySpecialty = {};

  appointments.forEach(a => {
    if (byStatus[a.status] !== undefined) byStatus[a.status]++;
    const spec = a.specialty || 'General';
    bySpecialty[spec] = (bySpecialty[spec] || 0) + 1;
  });

  res.json({
    success: true,
    data: {
      byStatus,
      bySpecialty,
      total: appointments.length
    }
  });
};

exports.getOccupancyReport = (req, res) => {
  const wards = db.getAll('wards');
  const wardBreakdown = {};

  wards.forEach(w => {
    if (!wardBreakdown[w.ward]) {
      wardBreakdown[w.ward] = { total: 0, occupied: 0, available: 0, type: w.type };
    }
    wardBreakdown[w.ward].total++;
    if (w.status === 'occupied') wardBreakdown[w.ward].occupied++;
    if (w.status === 'available') wardBreakdown[w.ward].available++;
  });

  res.json({
    success: true,
    data: wardBreakdown
  });
};

