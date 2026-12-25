const db = require('../database/db');
const { generateSeedData } = require('../database/seedData');

exports.syncAll = async (req, res) => {
  const fullData = await db.exportAll();
  fullData.users = fullData.users
    .filter(user => req.user.role === 'admin' || user.id === req.user.id)
    .map(({ password, ...user }) => user);
  if (req.user.role !== 'admin') {
    const allowed = ['id', 'hospitalName', 'address', 'phone', 'email', 'website', 'emergencyNo', 'currency', 'beds'];
    fullData.settings = fullData.settings.map(setting => Object.fromEntries(allowed.filter(key => Object.hasOwn(setting, key)).map(key => [key, setting[key]])));
  }
  res.json({
    success: true,
    timestamp: new Date().toISOString(),
    data: fullData
  });
};

exports.pushSync = async (req, res) => {
  const { table, records } = req.body;
  if (!table || !Array.isArray(records)) {
    return res.status(400).json({ success: false, message: 'Table name and array of records are required.' });
  }
  if (table === 'users') return res.status(403).json({ success: false, message: 'Manage user accounts through the user management API.' });

  await db.setCollection(table, records);
  res.json({
    success: true,
    message: `Table "${table}" synchronized with ${records.length} records.`
  });
};

exports.backup = async (req, res) => {
  const backupData = await db.exportAll();
  const filename = `hms_backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'application/json');
  res.send(JSON.stringify(backupData, null, 2));
};

exports.restore = async (req, res) => {
  const backupData = req.body;
  if (!backupData || typeof backupData !== 'object') {
    return res.status(400).json({ success: false, message: 'Valid JSON backup object required.' });
  }

  const ok = await db.importAll(backupData);
  if (!ok) {
    return res.status(500).json({ success: false, message: 'Failed to restore database.' });
  }

  res.json({
    success: true,
    message: 'Database restored successfully from backup.'
  });
};

exports.resetDatabase = async (req, res) => {
  const freshData = generateSeedData();
  delete freshData.users;
  await db.replaceData(freshData);
  res.json({
    success: true,
    message: 'Hospital records have been removed. User accounts were preserved.',
    data: freshData
  });
};

