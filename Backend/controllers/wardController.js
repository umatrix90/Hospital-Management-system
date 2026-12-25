const db = require('../database/db');
const { bedCapacity, canonicalBedType } = require('../database/bedCapacity');

exports.getAll = async (req, res) => {
  const { ward, status, type } = req.query;
  let wards = await db.getAll('wards');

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

exports.getStats = async (req, res) => {
  const wards = await db.getAll('wards');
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

exports.getById = async (req, res) => {
  const bed = await db.getById('wards', req.params.id);
  if (!bed) {
    return res.status(404).json({ success: false, message: 'Bed record not found' });
  }
  res.json({ success: true, data: bed });
};

exports.create = async (req, res) => {
  const { ward, type, roomNo, bedNo, pricePerDay } = req.body;
  const wardType = canonicalBedType(type || 'General');
  if (!wardType) return res.status(400).json({ success: false, message: 'Select a valid ward type.' });
  if (typeof ward !== 'string' || !ward.trim() || typeof roomNo !== 'string' || !roomNo.trim() || !Number.isInteger(Number(bedNo)) || Number(bedNo) < 1 || bedNo === '' || bedNo == null) {
    return res.status(400).json({ success: false, message: 'Ward, room number, and bed number are required.' });
  }
  if (pricePerDay !== undefined && (pricePerDay === '' || !Number.isFinite(Number(pricePerDay)) || Number(pricePerDay) < 0)) {
    return res.status(400).json({ success: false, message: 'Enter a valid daily price.' });
  }
  return db.withLock('hms_ward_capacity', async connection => {
    const existingBeds = await db.getAll('wards', connection);
    if (existingBeds.length >= 500 || existingBeds.filter(bed => canonicalBedType(bed.type) === wardType).length >= bedCapacity[wardType]) {
      return res.status(409).json({ success: false, message: `The ${wardType} ward has reached its bed capacity.` });
    }
    const duplicate = existingBeds.find(bed => String(bed.ward).toLowerCase() === ward.trim().toLowerCase() && String(bed.roomNo).toLowerCase() === roomNo.trim().toLowerCase() && Number(bed.bedNo) === Number(bedNo));
    if (duplicate) return res.status(409).json({ success: false, message: 'This bed already exists in this room.' });

    const newBed = await db.insert('wards', {
    id: req.body.id,
    ward: ward.trim(),
    type: wardType,
    roomNo: roomNo.trim(),
    bedNo: Number(bedNo),
    pricePerDay: pricePerDay === undefined ? 0 : Number(pricePerDay),
    status: 'available',
    patientId: null,
    patientName: null,
    admittedDate: null
    }, connection);

    res.status(201).json({
    success: true,
    message: 'Bed created successfully',
    data: newBed
    });
  });
};

exports.admitPatient = async (req, res) => {
  const { id } = req.params;
  const { patientId, admittedDate } = req.body;

  if (!patientId) {
    return res.status(400).json({ success: false, message: 'Patient ID is required.' });
  }

  const bed = await db.getById('wards', id);
  if (!bed) {
    return res.status(404).json({ success: false, message: 'Bed not found' });
  }
  if (bed.status !== 'available') {
    return res.status(409).json({ success: false, message: 'This bed is not available.' });
  }

  const patient = await db.getById('patients', patientId);
  if (!patient || patient.status !== 'active') return res.status(400).json({ success: false, message: 'Select an active patient.' });
  if (admittedDate && !/^\d{4}-\d{2}-\d{2}$/.test(admittedDate)) return res.status(400).json({ success: false, message: 'Enter a valid admission date.' });
  const pName = patient.name;

  const updatedBed = await db.update('wards', id, {
    status: 'occupied',
    patientId,
    patientName: pName,
    admittedDate: admittedDate || new Date().toISOString().split('T')[0]
  }, current => current.status === 'available');
  if (!updatedBed) return res.status(409).json({ success: false, message: 'This bed is no longer available. Refresh and select another bed.' });

  await db.insert('activity', {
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

exports.dischargePatient = async (req, res) => {
  const { id } = req.params;
  const bed = await db.getById('wards', id);
  if (!bed) {
    return res.status(404).json({ success: false, message: 'Bed not found' });
  }
  if (bed.status !== 'occupied') return res.status(409).json({ success: false, message: 'This bed is not currently occupied.' });

  const prevPatient = bed.patientName;

  const updatedBed = await db.update('wards', id, {
    status: 'available',
    patientId: null,
    patientName: null,
    admittedDate: null
  }, current => current.status === 'occupied' && current.patientId === bed.patientId);
  if (!updatedBed) return res.status(409).json({ success: false, message: 'The bed changed. Refresh and try again.' });

  if (prevPatient) {
    await db.insert('activity', {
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

exports.updateDetails = async (req, res) => {
  const { ward, roomNo, bedNo, pricePerDay } = req.body;
  if (typeof ward !== 'string' || !ward.trim() || typeof roomNo !== 'string' || !roomNo.trim() || bedNo === '' || bedNo == null || !Number.isInteger(Number(bedNo)) || Number(bedNo) < 1 || pricePerDay === '' || pricePerDay == null || !Number.isFinite(Number(pricePerDay)) || Number(pricePerDay) < 0) {
    return res.status(400).json({ success: false, message: 'Enter a ward, room, valid bed number and daily price.' });
  }
  return db.withLock('hms_ward_capacity', async connection => {
    const beds = await db.getAll('wards', connection);
    const existing = beds.find(bed => bed.id === req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Bed not found.' });
    const duplicate = beds.find(bed => bed.id !== existing.id && String(bed.ward).toLowerCase() === ward.trim().toLowerCase() && String(bed.roomNo).toLowerCase() === roomNo.trim().toLowerCase() && Number(bed.bedNo) === Number(bedNo));
    if (duplicate) return res.status(409).json({ success: false, message: 'This bed already exists in this room.' });
    const updated = await db.update('wards', existing.id, { ward: ward.trim(), roomNo: roomNo.trim(), bedNo: Number(bedNo), pricePerDay: Number(pricePerDay), ratePending: false }, null, connection);
    if (!updated) return res.status(404).json({ success: false, message: 'Bed not found.' });
    res.json({ success: true, data: updated });
  });
};

exports.update = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!['available', 'maintenance'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Choose available or maintenance. Use admission to occupy a bed.' });
  }
  const existing = await db.getById('wards', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Bed not found' });
  }
  if (existing.status === 'occupied') {
    return res.status(409).json({ success: false, message: 'Discharge the patient before changing the bed status.' });
  }

  const updated = await db.update('wards', id, { status }, current => current.status !== 'occupied');
  if (!updated) return res.status(409).json({ success: false, message: 'The bed changed. Refresh and try again.' });
  res.json({
    success: true,
    message: 'Bed record updated',
    data: updated
  });
};

exports.delete = async (req, res) => {
  const { id } = req.params;
  const existing = await db.getById('wards', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Bed not found' });
  }

  await db.remove('wards', id);
  res.json({
    success: true,
    message: 'Bed record removed'
  });
};

