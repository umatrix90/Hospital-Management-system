const fs = require('fs');
const path = require('path');
const db = require('./postgresDb');

async function migrate() {
  const backupPath = process.env.MYSQL_MIGRATION_BACKUP;
  if (!backupPath) throw new Error('Set MYSQL_MIGRATION_BACKUP to the reviewed local MySQL backup file.');
  if (process.env.CONFIRM_DUMMY_DATA_ONLY !== 'YES') {
    throw new Error('Import blocked. Set CONFIRM_DUMMY_DATA_ONLY=YES only after confirming the backup contains dummy data and no real patient information.');
  }

  const absolutePath = path.resolve(backupPath);
  const backup = JSON.parse(fs.readFileSync(absolutePath, 'utf8'));
  if (backup.format !== 'hms-mysql-backup-v1' || !backup.schema || !backup.tables) {
    throw new Error('Unsupported or incomplete MySQL backup file.');
  }
  for (const name of db.collections) {
    if (!Array.isArray(backup.tables[name]) || typeof backup.schema[name] !== 'string') {
      throw new Error(`The MySQL backup is missing the schema or data for ${name}.`);
    }
  }

  await db.initializeSchema();
  await db.importLegacyBackup(backup);
  console.log(`Imported the reviewed backup into PostgreSQL: ${absolutePath}`);
  console.log('All HMS collections and their record IDs/order were retained.');
}

migrate()
  .catch(error => {
    console.error('MySQL-to-PostgreSQL migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => db.close().catch(error => {
    console.error('Could not close the PostgreSQL connection pool:', error.message);
    process.exitCode = 1;
  }));
