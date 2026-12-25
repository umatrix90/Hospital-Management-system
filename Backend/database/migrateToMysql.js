// One-time import: refuses to overwrite a populated MySQL database.
const fs = require('fs');
const mysql = require('mysql2/promise');
const config = require('../config/config');
const { patientColumns, patientValues } = require('./patientColumns');
const names = ['users','settings','patients','doctors','appointments','prescriptions','labs','wards','billing','activity','ai_reports'];
(async () => {
  if (!/^[A-Za-z0-9_]+$/.test(config.mysql.database)) throw new Error('Invalid database name');
  const source = JSON.parse(fs.readFileSync(config.dataFile, 'utf8'));
  for (const name of names) {
    if (!Array.isArray(source[name])) throw new Error(`Missing collection ${name} in JSON source`);
    const ids = new Set();
    for (const record of source[name]) {
      if (!record.id || ids.has(String(record.id))) throw new Error(`Missing or duplicate id in ${name}`);
      ids.add(String(record.id));
    }
  }
  const connection = await mysql.createConnection({ ...config.mysql, database: undefined, charset: 'utf8mb4' });
  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${config.mysql.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await connection.query(`USE \`${config.mysql.database}\``);
    for (const name of names) {
      const fields = name === 'patients' ? ', ' + patientColumns.map(item => `\`${item.column}\` ${item.type} NULL`).join(', ') : '';
      await connection.query(`CREATE TABLE IF NOT EXISTS \`${name}\` (row_order BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, id VARCHAR(191) NOT NULL UNIQUE, record JSON NOT NULL${fields}) ENGINE=InnoDB`);
      const [rows] = await connection.query(`SELECT COUNT(*) AS total FROM \`${name}\``);
      if (rows[0].total) throw new Error(`Refusing to overwrite existing MySQL table ${name}`);
    }
    await connection.beginTransaction();
    try {
      for (const name of names) for (const record of source[name]) {
        const columns = name === 'patients' ? patientColumns.map(item => `\`${item.column}\``) : [];
        const values = [String(record.id), JSON.stringify(record), ...(name === 'patients' ? patientValues(record) : [])];
        await connection.execute(`INSERT INTO \`${name}\` (id, record${columns.length ? ', ' + columns.join(', ') : ''}) VALUES (${values.map(() => '?').join(', ')})`, values);
      }
      await connection.commit();
    } catch (err) { await connection.rollback(); throw err; }
    for (const name of names) console.log(`${name}: ${source[name].length}`);
  } finally { await connection.end(); }
})().catch(err => { console.error('Migration failed:', err.message); process.exitCode = 1; });
