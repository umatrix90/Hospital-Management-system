const db = require('../database/db');

exports.getAll = (req, res) => {
  const { ward, status, type } = req.query;
  let wards = db.getAll('wards');

  if (ward && ward !== 'all') {
    wards = wards.filter(w => w.ward.toLowerCase() === ward.toLowerCase());
  }
  if (type && type !== 'all') {
    wards = wards.filter(w => w.type.toLowerCase() === type.toLowerCase());
  }
  if (status && status !== 'all') {
    wards = wards.filter(w => w.status === status);
  }

  res.json({
    success: true,
    total: wards.length,
    data: wards
  });
};

exports.getStats = (req, res) => {
  const wards = db.getAll('wards');
  const totalBeds = wards.length;
  const occupiedBeds = wards.filter(w => w.status === 'occupied').length;
  const availableBeds = wards.filter(w => w.status === 'available').length;
  const maintenanceBeds = wards.filter(w => w.status === 'maintenance').length;
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  // Breakdown by ward type
  const byType = {};
  wards.forEach(w => {
    if (!byType[w.type]) {
      byType[w.type] = { total: 0, occupied: 0, available: 0 };
    }
    byType[w.type].total++;
    if (w.status === 'occupied') byType[w.type].occupied++;
    if (w.status === 'available') byType[w.type].available++;
  });

  res.json({
    success: true,
    data: {
      totalBeds,
      occupiedBeds,
      availableBeds,
      maintenanceBeds,
      occupancyRate,
      byType
    }
  });
};

exports.getById = (req, res) => {
  const bed = db.getById('wards', req.params.id);
  if (!bed) {
    return res.status(404).json({ success: false, message: 'Bed record not found' });
  }
  res.json({ success: true, data: bed });
};

exports.create = (req, res) => {
  const { ward, type, roomNo, bedNo, pricePerDay } = req.body;
  if (!ward || !roomNo || bedNo === undefined) {
    return res.status(400).json({ success: false, message: 'Ward, room number, and bed number are required.' });
  }

  const newBed = db.insert('wards', {
    ward,
    type: type || 'General',
    roomNo,
    bedNo: Number(bedNo),
    pricePerDay: Number(pricePerDay) || 80,
    status: 'available',
    patientId: null,
    patientName: null,
    admittedDate: null
  });

  res.status(201).json({
    success: true,
    message: 'Bed created successfully',
    data: newBed
  });
};

exports.admitPatient = (req, res) => {
  const { id } = req.params;
  const { patientId, patientName, admittedDate } = req.body;

  if (!patientId) {
    return res.status(400).json({ success: false, message: 'Patient ID is required.' });
  }

  const bed = db.getById('wards', id);
  if (!bed) {
    return res.status(404).json({ success: false, message: 'Bed not found' });
  }

  if (bed.status === 'occupied') {
    return res.status(400).json({ success: false, message: 'This bed is already occupied.' });
  }

  const patient = db.getById('patients', patientId);
  const pName = patientName || (patient ? patient.name : 'Unknown Patient');

  const updatedBed = db.update('wards', id, {
    status: 'occupied',
    patientId,
    patientName: pName,
    admittedDate: admittedDate || new Date().toISOString().split('T')[0]
  });

  db.insert('activity', {
    type: 'ward',
    msg: `Patient ${pName} admitted to ${bed.ward} (Bed #${bed.bedNo})`,
    time: new Date().toISOString()
  });

  res.json({
    success: true,
    message: `Patient ${pName} admitted successfully to Bed #${bed.bedNo}`,
    data: updatedBed
  });
};

exports.dischargePatient = (req, res) => {
  const { id } = req.params;
  const bed = db.getById('wards', id);
  if (!bed) {
    return res.status(404).json({ success: false, message: 'Bed not found' });
  }

  const prevPatient = bed.patientName;

  const updatedBed = db.update('wards', id, {
    status: 'available',
    patientId: null,
    patientName: null,
    admittedDate: null
  });

  if (prevPatient) {
    db.insert('activity', {
      type: 'ward',
      msg: `Patient ${prevPatient} discharged from ${bed.ward} (Bed #${bed.bedNo})`,
      time: new Date().toISOString()
    });
  }

  res.json({
    success: true,
    message: 'Patient discharged and bed is now available',
    data: updatedBed
  });
};

exports.update = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('wards', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Bed not found' });
  }

  const updated = db.update('wards', id, req.body);
  res.json({
    success: true,
    message: 'Bed record updated',
    data: updated
  });
};

exports.delete = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('wards', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Bed not found' });
  }

  db.remove('wards', id);
  res.json({
    success: true,
    message: 'Bed record removed'
  });
};

