// Add ordinary, editable patient columns without deleting existing records.
const mysql = require('mysql2/promise');
const config = require('../config/config');
const { patientColumns, patientValues } = require('./patientColumns');
(async () => {
  const db = await mysql.createConnection({ ...config.mysql, dateStrings: true });
  try {
    await db.query('CREATE TABLE IF NOT EXISTS hms_schema_migrations (migration_key VARCHAR(128) NOT NULL PRIMARY KEY, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB');
    const [migration] = await db.execute('SELECT migration_key FROM hms_schema_migrations WHERE migration_key = ?', ['patient_columns_v1']);
    const [records] = await db.query('SELECT id, record FROM patients');
    for (const row of records) {
      const record = typeof row.record === 'string' ? JSON.parse(row.record) : row.record;
      if (record.dob && !/^\d{4}-\d{2}-\d{2}$/.test(record.dob)) throw new Error('A patient date of birth is not in YYYY-MM-DD format; no columns have been changed.');
      for (const item of patientColumns) {
        const match = /^VARCHAR\((\d+)\)$/.exec(item.type);
        if (match && record[item.field] != null && String(record[item.field]).length > Number(match[1])) throw new Error(`A patient ${item.field} value is too long; no columns have been changed.`);
      }
    }
    const [existing] = await db.query('SHOW COLUMNS FROM patients');
    const present = new Set(existing.map(item => item.Field));
    const added = patientColumns.filter(item => !present.has(item.column));
    if (migration.length) {
      if (added.length) throw new Error('Patient column migration is marked complete but columns are missing.');
      console.log('Patient columns already migrated; no changes made.');
      return;
    }
    if (added.length) await db.query('ALTER TABLE patients ' + added.map(item => `ADD COLUMN \`${item.column}\` ${item.type} NULL`).join(', '));
    await db.beginTransaction();
    try {
      for (const row of records) {
        const record = typeof row.record === 'string' ? JSON.parse(row.record) : row.record;
        const values = patientValues(record);
        await db.execute(`UPDATE patients SET ${patientColumns.map(item => `\`${item.column}\` = COALESCE(\`${item.column}\`, ?)`).join(', ')} WHERE id = ?`, [...values, String(row.id)]);
      }
      await db.execute('INSERT INTO hms_schema_migrations (migration_key) VALUES (?)', ['patient_columns_v1']);
      await db.commit();
    } catch (error) { await db.rollback(); throw error; }
    console.log(`Added ${added.length} patient columns and retained ${records.length} existing patient records.`);
  } finally { await db.end(); }
})().catch(error => { console.error('Patient column migration failed:', error.message); process.exitCode = 1; });
