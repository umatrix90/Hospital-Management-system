const db = require('../database/db');

exports.getAll = async (req, res) => {
  const { status, patientId, search } = req.query;
  let billing = await db.getAll('billing');

  if (status && status !== 'all') {
    billing = billing.filter(b => b.status === status);
  }
  if (patientId) {
    billing = billing.filter(b => b.patientId === patientId);
  }
  if (search) {
    const q = search.toLowerCase();
    billing = billing.filter(b =>
      (b.patientName && b.patientName.toLowerCase().includes(q)) ||
      (b.doctorName && b.doctorName.toLowerCase().includes(q)) ||
      (b.id && b.id.toLowerCase().includes(q))
    );
  }

  // Sort newest first
  billing.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  res.json({
    success: true,
    total: billing.length,
    data: billing
  });
};

exports.getStats = async (req, res) => {
  const billing = await db.getAll('billing');
  const totalInvoices = billing.length;
  const paidInvoices = billing.filter(b => b.status === 'paid');
  const pendingInvoices = billing.filter(b => b.status === 'pending');

  const totalRevenue = paidInvoices.reduce((sum, b) => sum + (Number(b.total) || 0), 0);
  const pendingAmount = pendingInvoices.reduce((sum, b) => sum + (Number(b.total) || 0), 0);

  res.json({
    success: true,
    data: {
      totalInvoices,
      paidCount: paidInvoices.length,
      pendingCount: pendingInvoices.length,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      pendingAmount: Math.round(pendingAmount * 100) / 100
    }
  });
};

exports.getById = async (req, res) => {
  const invoice = await db.getById('billing', req.params.id);
  if (!invoice) {
    return res.status(404).json({ success: false, message: 'Invoice not found' });
  }
  res.json({ success: true, data: invoice });
};

exports.create = async (req, res) => {
  const { patientId, patientName, doctorId, doctorName, appointmentId, date, items, taxRate, status, paymentMethod } = req.body;
  if (!patientId || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Patient and at least one bill item are required.' });
  }

  const patient = await db.getById('patients', patientId);
  const doctor = doctorId ? await db.getById('doctors', doctorId) : null;

  const subtotal = items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
  const taxPct = taxRate !== undefined ? Number(taxRate) : 0.08;
  const tax = Math.round(subtotal * taxPct * 100) / 100;
  const total = Math.round((subtotal + tax) * 100) / 100;

  const isPaid = status === 'paid';
  const newInvoice = await db.insert('billing', {
    id: req.body.id,
    patientId,
    patientName: patientName || (patient ? patient.name : 'Unknown Patient'),
    doctorId: doctorId || '',
    doctorName: doctorName || (doctor ? doctor.name : ''),
    appointmentId: appointmentId || '',
    date: date || new Date().toISOString().split('T')[0],
    items,
    subtotal,
    tax,
    total,
    ...(isPaid ? { status: 'paid', paymentMethod: paymentMethod || 'Cash', paidAt: new Date().toISOString() } :
      (status === 'pending' || status === 'partial' ? { status, paymentMethod: null, paidAt: null } : {}))
  });

  await db.insert('activity', {
    type: 'billing',
    msg: `New invoice #${newInvoice.id} generated for ${newInvoice.patientName} ($${total})`,
    time: new Date().toISOString()
  });

  res.status(201).json({
    success: true,
    message: 'Invoice created successfully',
    data: newInvoice
  });
};

exports.markPaid = async (req, res) => {
  const { id } = req.params;
  const { paymentMethod } = req.body;

  const invoice = await db.getById('billing', id);
  if (!invoice) {
    return res.status(404).json({ success: false, message: 'Invoice not found' });
  }

  const updated = await db.update('billing', id, {
    status: 'paid',
    paymentMethod: paymentMethod || 'Cash',
    paidAt: new Date().toISOString()
  });

  await db.insert('activity', {
    type: 'billing',
    msg: `Invoice #${id} marked as paid via ${paymentMethod || 'Cash'} ($${invoice.total})`,
    time: new Date().toISOString()
  });

  res.json({
    success: true,
    message: 'Invoice marked as paid successfully',
    data: updated
  });
};

exports.update = async (req, res) => {
  const { id } = req.params;
  const existing = await db.getById('billing', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Invoice not found' });
  }

  const updated = await db.update('billing', id, req.body);
  res.json({
    success: true,
    message: 'Invoice updated',
    data: updated
  });
};

exports.delete = async (req, res) => {
  const { id } = req.params;
  const existing = await db.getById('billing', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Invoice not found' });
  }

  await db.remove('billing', id);
  res.json({
    success: true,
    message: 'Invoice deleted successfully'
  });
};

