const db = require('../database/db');

exports.getAll = async (req, res) => {
  const { limit, type } = req.query;
  let activities = await db.getAll('activity');

  if (type) {
    activities = activities.filter(a => a.type === type);
  }

  // Sort newest first
  activities.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));

  const max = parseInt(limit, 10) || 50;
  activities = activities.slice(0, max);

  res.json({
    success: true,
    total: activities.length,
    data: activities
  });
};

exports.create = async (req, res) => {
  const { type, msg, time } = req.body;
  if (!msg) {
    return res.status(400).json({ success: false, message: 'Message is required.' });
  }

  const newActivity = await db.insert('activity', {
    id: req.body.id,
    type: type || 'general',
    msg,
    time: time || new Date().toISOString()
  });

  res.status(201).json({
    success: true,
    data: newActivity
  });
};

