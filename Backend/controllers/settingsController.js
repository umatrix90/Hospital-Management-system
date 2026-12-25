const db = require('../database/db');

exports.getSettings = async (req, res) => {
  const settingsList = await db.getAll('settings');
  const settings = settingsList[0] || {
    id: 'main',
    hospitalName: 'MediCare General Hospital',
    address: '123 Healthcare Blvd, Medical City, HC 45678',
    phone: '+1 (555) 123-4567',
    email: 'info@medicarehospital.com',
    website: 'www.medicarehospital.com',
    emergencyNo: '+1 (555) 911-0000',
    currency: 'USD',
    timezone: 'America/New_York',
    beds: 150
  };
  res.json({ success: true, data: settings });
};

exports.updateSettings = async (req, res) => {
  const settingsList = await db.getAll('settings');
  const current = settingsList[0];
  let updated;

  if (current) {
    updated = await db.update('settings', current.id, req.body);
  } else {
    updated = await db.insert('settings', { id: 'main', ...req.body });
  }

  await db.insert('activity', {
    type: 'settings',
    msg: 'Hospital system settings updated',
    time: new Date().toISOString()
  });

  res.json({
    success: true,
    message: 'Settings updated successfully',
    data: updated
  });
};

