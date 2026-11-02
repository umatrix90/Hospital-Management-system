const db = require('../database/db');

exports.getAll = (req, res) => {
  const { specialty, status, search } = req.query;
  let doctors = db.getAll('doctors');

  if (search) {
    const q = search.toLowerCase();
    doctors = doctors.filter(d =>
      (d.name && d.name.toLowerCase().includes(q)) ||
      (d.specialty && d.specialty.toLowerCase().includes(q)) ||
      (d.qualification && d.qualification.toLowerCase().includes(q))
    );
  }

  if (specialty && specialty !== 'all') {
    doctors = doctors.filter(d => d.specialty.toLowerCase() === specialty.toLowerCase());
  }

  if (status && status !== 'all') {
    doctors = doctors.filter(d => d.status === status);
  }

  res.json({
    success: true,
    total: doctors.length,
    data: doctors
  });
};

exports.getById = (req, res) => {
  const doctor = db.getById('doctors', req.params.id);
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }
  res.json({ success: true, data: doctor });
};

exports.create = (req, res) => {
  const { name, specialty, qualification, phone, email, experience, consultFee, schedule, status } = req.body;
  if (!name || !specialty) {
    return res.status(400).json({ success: false, message: 'Name and specialty are required.' });
  }

  const newDoc = db.insert('doctors', {
    name,
    specialty,
    qualification: qualification || 'MD',
    phone: phone || '',
    email: email || '',
    experience: Number(experience) || 0,
    consultFee: Number(consultFee) || 100,
    schedule: schedule || 'Mon-Fri 09:00 - 17:00',
    status: status || 'active',
    avatar: name.substring(0, 2).toUpperCase()
  });

  db.insert('activity', {
    type: 'doctor',
    msg: `Doctor ${name} (${specialty}) added to staff`,
    time: new Date().toISOString()
  });

  res.status(201).json({
    success: true,
    message: 'Doctor added successfully',
    data: newDoc
  });
};

exports.update = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('doctors', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  const updates = { ...req.body };
  if (updates.consultFee !== undefined) updates.consultFee = Number(updates.consultFee);
  if (updates.experience !== undefined) updates.experience = Number(updates.experience);
  if (updates.name && !updates.avatar) updates.avatar = updates.name.substring(0, 2).toUpperCase();

  const updated = db.update('doctors', id, updates);

  res.json({
    success: true,
    message: 'Doctor profile updated',
    data: updated
  });
};

exports.delete = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('doctors', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  db.remove('doctors', id);

  db.insert('activity', {
    type: 'doctor',
    msg: `Doctor ${existing.name} removed`,
    time: new Date().toISOString()
  });

  res.json({
    success: true,
    message: 'Doctor removed successfully'
  });
};

