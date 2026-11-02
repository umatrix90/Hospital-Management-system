const db = require('../database/db');

exports.getAll = (req, res) => {
  const { doctorId, patientId, date, status, search } = req.query;
  let appointments = db.getAll('appointments');

  if (doctorId) {
    appointments = appointments.filter(a => a.doctorId === doctorId);
  }
  if (patientId) {
    appointments = appointments.filter(a => a.patientId === patientId);
  }
  if (date) {
    appointments = appointments.filter(a => a.date === date);
  }
  if (status && status !== 'all') {
    appointments = appointments.filter(a => a.status === status);
  }
  if (search) {
    const q = search.toLowerCase();
    appointments = appointments.filter(a =>
      (a.patientName && a.patientName.toLowerCase().includes(q)) ||
      (a.doctorName && a.doctorName.toLowerCase().includes(q)) ||
      (a.reason && a.reason.toLowerCase().includes(q))
    );
  }

  // Sort descending by date + time
  appointments.sort((a, b) => (`${b.date} ${b.time}` > `${a.date} ${a.time}` ? 1 : -1));

  res.json({
    success: true,
    total: appointments.length,
    data: appointments
  });
};

exports.getById = (req, res) => {
  const appointment = db.getById('appointments', req.params.id);
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }
  res.json({ success: true, data: appointment });
};

exports.create = (req, res) => {
  const { patientId, patientName, doctorId, doctorName, specialty, date, time, reason, fee, notes, status } = req.body;
  if (!patientId || !doctorId || !date || !time) {
    return res.status(400).json({ success: false, message: 'Patient, doctor, date, and time are required.' });
  }

  // Check for conflicts: same doctor, same date, same time (if not cancelled)
  const conflict = db.findOne('appointments', a =>
    a.doctorId === doctorId &&
    a.date === date &&
    a.time === time &&
    a.status !== 'cancelled'
  );

  if (conflict) {
    return res.status(409).json({
      success: false,
      message: `Doctor already has an appointment scheduled at ${time} on ${date}.`
    });
  }

  const patient = db.getById('patients', patientId);
  const doctor = db.getById('doctors', doctorId);

  const newAppointment = db.insert('appointments', {
    patientId,
    patientName: patientName || (patient ? patient.name : 'Unknown Patient'),
    doctorId,
    doctorName: doctorName || (doctor ? doctor.name : 'Unknown Doctor'),
    specialty: specialty || (doctor ? doctor.specialty : 'General'),
    date,
    time,
    reason: reason || 'Consultation',
    status: status || 'scheduled',
    fee: Number(fee !== undefined ? fee : (doctor ? doctor.consultFee : 100)),
    notes: notes || ''
  });

  db.insert('activity', {
    type: 'appointment',
    msg: `Appointment scheduled for ${newAppointment.patientName} with ${newAppointment.doctorName}`,
    time: new Date().toISOString()
  });

  res.status(201).json({
    success: true,
    message: 'Appointment scheduled successfully',
    data: newAppointment
  });
};

exports.update = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('appointments', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  const updates = { ...req.body };
  if (updates.fee !== undefined) updates.fee = Number(updates.fee);

  const updated = db.update('appointments', id, updates);

  res.json({
    success: true,
    message: 'Appointment updated successfully',
    data: updated
  });
};

exports.updateStatus = (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const valid = ['scheduled', 'confirmed', 'completed', 'cancelled'];

  if (!status || !valid.includes(status)) {
    return res.status(400).json({ success: false, message: `Status must be one of: ${valid.join(', ')}` });
  }

  const existing = db.getById('appointments', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  const updated = db.update('appointments', id, { status });

  db.insert('activity', {
    type: 'appointment',
    msg: `Appointment for ${existing.patientName} marked as ${status}`,
    time: new Date().toISOString()
  });

  res.json({
    success: true,
    message: `Appointment status updated to ${status}`,
    data: updated
  });
};

exports.delete = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('appointments', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  db.remove('appointments', id);

  res.json({
    success: true,
    message: 'Appointment cancelled/deleted successfully'
  });
};

