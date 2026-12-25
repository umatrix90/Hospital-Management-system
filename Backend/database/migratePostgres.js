const db = require('./postgresDb');

db.initializeSchema()
  .then(() => db.checkConnection())
  .then(() => console.log('PostgreSQL HMS schema is current. Existing collection tables and records were not reset.'))
  .catch(error => {
    console.error('PostgreSQL schema migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => db.close().catch(error => {
    console.error('Could not close the PostgreSQL connection pool:', error.message);
    process.exitCode = 1;
  }));
