const db = require('../database/db');

exports.getAll = (req, res) => {
  const { search, status, page, limit } = req.query;
  let patients = db.getAll('patients');

  if (search) {
    const q = search.toLowerCase();
    patients = patients.filter(p =>
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.phone && p.phone.includes(q)) ||
      (p.email && p.email.toLowerCase().includes(q)) ||
      (p.bloodGroup && p.bloodGroup.toLowerCase().includes(q))
    );
  }

  if (status && status !== 'all') {
    patients = patients.filter(p => p.status === status);
  }

  // Sort newest first
  patients.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  const total = patients.length;
  const pageNum = parseInt(page, 10) || 1;
  const perPage = parseInt(limit, 10) || total || 10;
  const start = (pageNum - 1) * perPage;
  const items = patients.slice(start, start + perPage);

  res.json({
    success: true,
    total,
    page: pageNum,
    limit: perPage,
    pages: Math.ceil(total / perPage),
    data: items
  });
};

exports.getStats = (req, res) => {
  const patients = db.getAll('patients');
  const wards = db.getAll('wards');
  const appointments = db.getAll('appointments');
  const today = new Date().toISOString().split('T')[0];

  const total = patients.length;
  const active = patients.filter(p => p.status === 'active').length;
  const admitted = wards.filter(w => w.status === 'occupied').length;
  const appointmentsToday = appointments.filter(a => a.date === today).length;

  res.json({
    success: true,
    data: {
      total,
      active,
      admitted,
      appointmentsToday
    }
  });
};

exports.getById = (req, res) => {
  const patient = db.getById('patients', req.params.id);
  if (!patient) {
    return res.status(404).json({ success: false, message: 'Patient not found' });
  }
  res.json({ success: true, data: patient });
};

exports.getHistory = (req, res) => {
  const { id } = req.params;
  const patient = db.getById('patients', id);
  if (!patient) {
    return res.status(404).json({ success: false, message: 'Patient not found' });
  }

  const appointments = db.find('appointments', a => a.patientId === id);
  const prescriptions = db.find('prescriptions', p => p.patientId === id);
  const labs = db.find('labs', l => l.patientId === id);
  const billing = db.find('billing', b => b.patientId === id);
  const admittedWard = db.findOne('wards', w => w.patientId === id);

  res.json({
    success: true,
    data: {
      patient,
      appointments,
      prescriptions,
      labs,
      billing,
      admittedWard
    }
  });
};

exports.create = (req, res) => {
  const { name, dob, gender, bloodGroup, phone, email, address, insurance, status } = req.body;
  if (!name || !dob || !gender) {
    return res.status(400).json({ success: false, message: 'Name, date of birth, and gender are required.' });
  }

  const age = Math.floor((new Date() - new Date(dob)) / (365.25 * 24 * 3600 * 1000));
  const newPatient = db.insert('patients', {
    name,
    dob,
    age,
    gender,
    bloodGroup: bloodGroup || '',
    phone: phone || '',
    email: email || '',
    address: address || '',
    insurance: insurance || 'None',
    status: status || 'active',
    avatar: name.substring(0, 2).toUpperCase()
  });

  db.insert('activity', {
    type: 'patient',
    msg: `New patient ${name} registered`,
    time: new Date().toISOString()
  });

  res.status(201).json({
    success: true,
    message: 'Patient registered successfully',
    data: newPatient
  });
};

exports.update = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('patients', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Patient not found' });
  }

  const updates = { ...req.body };
  if (updates.dob) {
    updates.age = Math.floor((new Date() - new Date(updates.dob)) / (365.25 * 24 * 3600 * 1000));
  }
  if (updates.name && !updates.avatar) {
    updates.avatar = updates.name.substring(0, 2).toUpperCase();
  }

  const updated = db.update('patients', id, updates);

  db.insert('activity', {
    type: 'patient',
    msg: `Patient ${updated.name} profile updated`,
    time: new Date().toISOString()
  });

  res.json({
    success: true,
    message: 'Patient updated successfully',
    data: updated
  });
};

exports.delete = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('patients', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Patient not found' });
  }

  db.remove('patients', id);

  db.insert('activity', {
    type: 'patient',
    msg: `Patient record ${existing.name} deleted`,
    time: new Date().toISOString()
  });

  res.json({
    success: true,
    message: 'Patient record deleted successfully'
  });
};

