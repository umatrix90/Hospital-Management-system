const db = require('../database/db');

exports.getAll = (req, res) => {
  const { status, patientId, category, search } = req.query;
  let labs = db.getAll('labs');

  if (status && status !== 'all') {
    labs = labs.filter(l => l.status === status);
  }
  if (patientId) {
    labs = labs.filter(l => l.patientId === patientId);
  }
  if (category && category !== 'all') {
    labs = labs.filter(l => l.category && l.category.toLowerCase() === category.toLowerCase());
  }
  if (search) {
    const q = search.toLowerCase();
    labs = labs.filter(l =>
      (l.patientName && l.patientName.toLowerCase().includes(q)) ||
      (l.testName && l.testName.toLowerCase().includes(q)) ||
      (l.category && l.category.toLowerCase().includes(q))
    );
  }

  // Sort descending by date
  labs.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  res.json({
    success: true,
    total: labs.length,
    data: labs
  });
};

exports.getById = (req, res) => {
  const lab = db.getById('labs', req.params.id);
  if (!lab) {
    return res.status(404).json({ success: false, message: 'Lab test not found' });
  }
  res.json({ success: true, data: lab });
};

exports.create = (req, res) => {
  const { patientId, patientName, doctorId, doctorName, testName, category, date, status, result, normalRange, unit, notes } = req.body;
  if (!patientId || !testName) {
    return res.status(400).json({ success: false, message: 'Patient and test name are required.' });
  }

  const patient = db.getById('patients', patientId);
  const doctor = doctorId ? db.getById('doctors', doctorId) : null;

  const newLab = db.insert('labs', {
    patientId,
    patientName: patientName || (patient ? patient.name : 'Unknown Patient'),
    doctorId: doctorId || '',
    doctorName: doctorName || (doctor ? doctor.name : ''),
    testName,
    category: category || 'General',
    date: date || new Date().toISOString().split('T')[0],
    status: status || 'pending',
    result: result || '',
    normalRange: normalRange || '',
    unit: unit || '',
    notes: notes || ''
  });

  db.insert('activity', {
    type: 'lab',
    msg: `Lab test "${testName}" ordered for ${newLab.patientName}`,
    time: new Date().toISOString()
  });

  res.status(201).json({
    success: true,
    message: 'Lab test created successfully',
    data: newLab
  });
};

exports.update = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('labs', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Lab test not found' });
  }

  const updated = db.update('labs', id, req.body);

  if (req.body.status === 'completed' && existing.status !== 'completed') {
    db.insert('activity', {
      type: 'lab',
      msg: `Lab results ready for ${existing.patientName} (${existing.testName})`,
      time: new Date().toISOString()
    });
  }

  res.json({
    success: true,
    message: 'Lab test updated successfully',
    data: updated
  });
};

exports.delete = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('labs', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Lab test not found' });
  }

  db.remove('labs', id);

  res.json({
    success: true,
    message: 'Lab test deleted successfully'
  });
};

