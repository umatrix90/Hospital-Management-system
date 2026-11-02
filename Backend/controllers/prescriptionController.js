const db = require('../database/db');

exports.getAll = (req, res) => {
  const { patientId, doctorId, search } = req.query;
  let prescriptions = db.getAll('prescriptions');

  if (patientId) {
    prescriptions = prescriptions.filter(p => p.patientId === patientId);
  }
  if (doctorId) {
    prescriptions = prescriptions.filter(p => p.doctorId === doctorId);
  }
  if (search) {
    const q = search.toLowerCase();
    prescriptions = prescriptions.filter(p =>
      (p.patientName && p.patientName.toLowerCase().includes(q)) ||
      (p.doctorName && p.doctorName.toLowerCase().includes(q)) ||
      (p.diagnosis && p.diagnosis.toLowerCase().includes(q))
    );
  }

  // Sort descending by date
  prescriptions.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  res.json({
    success: true,
    total: prescriptions.length,
    data: prescriptions
  });
};

exports.getById = (req, res) => {
  const prescription = db.getById('prescriptions', req.params.id);
  if (!prescription) {
    return res.status(404).json({ success: false, message: 'Prescription not found' });
  }
  res.json({ success: true, data: prescription });
};

exports.create = (req, res) => {
  const { patientId, patientName, doctorId, doctorName, doctorSpecialty, date, diagnosis, medications, notes } = req.body;
  if (!patientId || !doctorId || !diagnosis) {
    return res.status(400).json({ success: false, message: 'Patient, doctor, and diagnosis are required.' });
  }

  const patient = db.getById('patients', patientId);
  const doctor = db.getById('doctors', doctorId);

  const newPrescription = db.insert('prescriptions', {
    patientId,
    patientName: patientName || (patient ? patient.name : 'Unknown Patient'),
    doctorId,
    doctorName: doctorName || (doctor ? doctor.name : 'Unknown Doctor'),
    doctorSpecialty: doctorSpecialty || (doctor ? doctor.specialty : ''),
    date: date || new Date().toISOString().split('T')[0],
    diagnosis,
    medications: Array.isArray(medications) ? medications : [],
    notes: notes || ''
  });

  db.insert('activity', {
    type: 'prescription',
    msg: `New prescription issued for ${newPrescription.patientName} by ${newPrescription.doctorName}`,
    time: new Date().toISOString()
  });

  res.status(201).json({
    success: true,
    message: 'Prescription created successfully',
    data: newPrescription
  });
};

exports.update = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('prescriptions', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Prescription not found' });
  }

  const updated = db.update('prescriptions', id, req.body);

  res.json({
    success: true,
    message: 'Prescription updated successfully',
    data: updated
  });
};

exports.delete = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('prescriptions', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Prescription not found' });
  }

  db.remove('prescriptions', id);

  res.json({
    success: true,
    message: 'Prescription deleted successfully'
  });
};

