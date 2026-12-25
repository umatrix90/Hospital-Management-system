const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config/config');
const collections = require('./postgresDb').collections;

async function createBackup() {
  const connection = await mysql.createConnection({ ...config.mysql, dateStrings: true });
  try {
    const tables = {};
    for (const name of collections) {
      const [[schema]] = await connection.query(`SHOW CREATE TABLE \`${name}\``);
      const [{ sql: createSql }] = Object.entries(schema).map(([key, value]) => ({ key, sql: value })).filter(item => item.key.startsWith('Create Table'));
      const [rows] = await connection.query(`SELECT * FROM \`${name}\` ORDER BY row_order`);
      tables[name] = { createSql, rows };
    }

    fs.mkdirSync(config.backupDirectory, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(config.backupDirectory, `mysql-before-postgres-${timestamp}.json`);
    fs.writeFileSync(backupPath, JSON.stringify({
      format: 'hms-mysql-backup-v1',
      createdAt: new Date().toISOString(),
      database: config.mysql.database,
      tables: Object.fromEntries(collections.map(name => [name, tables[name].rows])),
      schema: Object.fromEntries(collections.map(name => [name, tables[name].createSql]))
    }, null, 2), { encoding: 'utf8', flag: 'wx', mode: 0o600 });

    console.log(`MySQL backup created: ${backupPath}`);
    for (const name of collections) console.log(`${name}: ${tables[name].rows.length} records`);
    return backupPath;
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  createBackup().catch(error => {
    console.error('MySQL backup failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { createBackup };
