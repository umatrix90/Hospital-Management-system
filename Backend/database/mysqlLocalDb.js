const mysql = require('mysql2/promise');
const crypto = require('crypto');
const config = require('../config/config');
const { generateSeedData } = require('./seedData');
const { patientColumns, patientValues } = require('./patientColumns');

// One table per HMS collection; JSON retains all existing record fields and IDs.
const collections = ['users', 'settings', 'patients', 'doctors', 'appointments', 'prescriptions', 'labs', 'wards', 'billing', 'activity', 'ai_reports'];
const pool = mysql.createPool({ ...config.mysql, waitForConnections: true, connectionLimit: 10, charset: 'utf8mb4', dateStrings: true });
function table(name) {
  if (!collections.includes(name)) throw new Error(`Unknown collection: ${name}`);
  return `\`${name}\``;
}
function parse(row, name) {
  const record = typeof row.record === 'string' ? JSON.parse(row.record) : row.record;
  if (name === 'patients') {
    for (const { column, field } of patientColumns) record[field] = row[column];
    if (record.dob) record.age = Math.floor((new Date() - new Date(record.dob)) / (365.25 * 24 * 3600 * 1000));
  }
  return record;
}
async function insertRecord(connection, name, record) {
  const columns = name === 'patients' ? patientColumns.map(item => `\`${item.column}\``) : [];
  const values = [String(record.id), JSON.stringify(record), ...(name === 'patients' ? patientValues(record) : [])];
  const placeholders = values.map(() => '?').join(', ');
  await connection.execute(`INSERT INTO ${table(name)} (id, record${columns.length ? ', ' + columns.join(', ') : ''}) VALUES (${placeholders})`, values);
}
class DatabaseManager {
  // The local MySQL database must already have the HMS tables.
  async initializeSchema() {}
  async close() { await pool.end(); }
  async checkConnection() { await pool.query('SELECT 1'); for (const name of collections) await pool.query(`SELECT ${name === 'patients' ? patientColumns.map(x => `\`${x.column}\``).join(', ') : '1'} FROM ${table(name)} LIMIT 1`); }
  async withLock(name, action) {
    const connection = await pool.getConnection();
    let acquired = false;
    try {
      const [[row]] = await connection.execute('SELECT GET_LOCK(?, 10) AS acquired', [name]);
      if (row.acquired !== 1) throw new Error('Could not lock the bed inventory. Please try again.');
      acquired = true;
      return await action(connection);
    } finally {
      try { if (acquired) await connection.execute('SELECT RELEASE_LOCK(?)', [name]); }
      finally { connection.release(); }
    }
  }
  async getAll(name, connection = pool) { const [rows] = await connection.query(`SELECT ${name === 'patients' ? '*' : 'record'} FROM ${table(name)} ORDER BY row_order`); return rows.map(row => parse(row, name)); }
  async getById(name, id) { const [rows] = await pool.execute(`SELECT ${name === 'patients' ? '*' : 'record'} FROM ${table(name)} WHERE id = ?`, [String(id)]); return rows.length ? parse(rows[0], name) : null; }
  async find(name, filter) { const all = await this.getAll(name); return typeof filter === 'function' ? all.filter(filter) : all; }
  async findOne(name, filter) { return (await this.getAll(name)).find(filter) || null; }
  async count(name, filter) { return (await this.find(name, filter)).length; }
  async insert(name, doc, connection = pool) {
    const record = { ...doc, id: doc.id || `${name.slice(0, 3)}_${crypto.randomUUID()}`, createdAt: doc.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
    await insertRecord(connection, name, record);
    return record;
  }
  async update(name, id, updates, condition = null, lockedConnection = null) {
    const connection = lockedConnection || await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [rows] = await connection.execute(`SELECT ${name === 'patients' ? '*' : 'record'} FROM ${table(name)} WHERE id = ? FOR UPDATE`, [String(id)]);
      if (!rows.length) { await connection.rollback(); return null; }
      const existing = parse(rows[0], name);
      if (condition && !condition(existing)) { await connection.rollback(); return null; }
      const updated = { ...existing, ...updates, id: existing.id, updatedAt: new Date().toISOString() };
      const fields = name === 'patients' ? patientColumns.map(item => `\`${item.column}\` = ?`) : [];
      await connection.execute(`UPDATE ${table(name)} SET record = ?${fields.length ? ', ' + fields.join(', ') : ''} WHERE id = ?`, [JSON.stringify(updated), ...(name === 'patients' ? patientValues(updated) : []), String(id)]);
      await connection.commit();
      return updated;
    } catch (err) { await connection.rollback(); throw err; } finally { if (!lockedConnection) connection.release(); }
  }
  async remove(name, id) { const [result] = await pool.execute(`DELETE FROM ${table(name)} WHERE id = ?`, [String(id)]); return result.affectedRows > 0; }
  async setCollection(name, records) { await this.replaceData({ [name]: records }); return records; }
  async exportAll() { const result = {}; for (const name of collections) result[name] = await this.getAll(name); return result; }
  async replaceData(data) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      for (const [name, records] of Object.entries(data)) {
        if (!Array.isArray(records)) throw new Error(`Invalid records for ${name}`);
        const target = table(name);
        await connection.query(`DELETE FROM ${target}`);
        for (const record of records) {
          if (!record || !record.id) throw new Error(`Missing record ID in ${name}`);
          await insertRecord(connection, name, record);
        }
      }
      await connection.commit();
    } catch (err) { await connection.rollback(); throw err; } finally { connection.release(); }
  }
  async importAll(data) { if (!data || typeof data !== 'object' || collections.some(name => !Array.isArray(data[name]))) return false; await this.replaceData(data); return true; }
  async reset() { const data = generateSeedData(); await this.replaceData(data); return data; }
}
module.exports = new DatabaseManager();
module.exports.collections = collections;
module.exports.pool = pool;
