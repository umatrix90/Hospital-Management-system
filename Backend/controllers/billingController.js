const db = require('../database/db');

exports.getAll = (req, res) => {
  const { status, patientId, search } = req.query;
  let billing = db.getAll('billing');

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

exports.getStats = (req, res) => {
  const billing = db.getAll('billing');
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

exports.getById = (req, res) => {
  const invoice = db.getById('billing', req.params.id);
  if (!invoice) {
    return res.status(404).json({ success: false, message: 'Invoice not found' });
  }
  res.json({ success: true, data: invoice });
};

exports.create = (req, res) => {
  const { patientId, patientName, doctorId, doctorName, appointmentId, date, items, taxRate, status, paymentMethod } = req.body;
  if (!patientId || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Patient and at least one bill item are required.' });
  }

  const patient = db.getById('patients', patientId);
  const doctor = doctorId ? db.getById('doctors', doctorId) : null;

  const subtotal = items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
  const taxPct = taxRate !== undefined ? Number(taxRate) : 0.08;
  const tax = Math.round(subtotal * taxPct * 100) / 100;
  const total = Math.round((subtotal + tax) * 100) / 100;

  const isPaid = status === 'paid';
  const newInvoice = db.insert('billing', {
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
    status: isPaid ? 'paid' : 'pending',
    paymentMethod: isPaid ? (paymentMethod || 'Cash') : null,
    paidAt: isPaid ? new Date().toISOString() : null
  });

  db.insert('activity', {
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

exports.markPaid = (req, res) => {
  const { id } = req.params;
  const { paymentMethod } = req.body;

  const invoice = db.getById('billing', id);
  if (!invoice) {
    return res.status(404).json({ success: false, message: 'Invoice not found' });
  }

  const updated = db.update('billing', id, {
    status: 'paid',
    paymentMethod: paymentMethod || 'Cash',
    paidAt: new Date().toISOString()
  });

  db.insert('activity', {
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

exports.update = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('billing', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Invoice not found' });
  }

  const updated = db.update('billing', id, req.body);
  res.json({
    success: true,
    message: 'Invoice updated',
    data: updated
  });
};

exports.delete = (req, res) => {
  const { id } = req.params;
  const existing = db.getById('billing', id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Invoice not found' });
  }

  db.remove('billing', id);
  res.json({
    success: true,
    message: 'Invoice deleted successfully'
  });
};

