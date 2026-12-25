const fs = require('fs');
const path = require('path');

function postgresPoolOptions(config) {
  const { sslCa, sslCaPath, connectionString, ...options } = config;
  if (sslCa && sslCaPath) throw new Error('Set only one of PGSSL_CA and PGSSL_CA_PATH.');
  const ca = sslCaPath
    ? fs.readFileSync(path.resolve(__dirname, '..', sslCaPath), 'utf8')
    : sslCa && sslCa.replace(/\\n/g, '\n');
  const url = connectionString ? new URL(connectionString) : null;
  if (url && url.hostname.endsWith('.aivencloud.com') && !ca) {
    throw new Error('Aiven requires its CA certificate in PGSSL_CA or PGSSL_CA_PATH.');
  }
  if (ca && url) {
    // node-postgres parses these URL parameters into its own SSL config,
    // which would otherwise replace the CA supplied below.
    for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'uselibpqcompat']) {
      url.searchParams.delete(key);
    }
  }
  return {
    ...options,
    connectionString: url ? url.toString() : connectionString,
    ...(ca ? { ssl: { rejectUnauthorized: true, ca } } : {})
  };
}

module.exports = { postgresPoolOptions };
