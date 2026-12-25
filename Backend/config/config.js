const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '..', '.env.mysql') });

const isProduction = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET || (isProduction ? '' : 'local-development-only-secret-change-before-deploy');
if (isProduction && jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be set to a random value of at least 32 characters in production.');
}

const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5000,http://127.0.0.1:5000,http://localhost:5500')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);
const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (![0, 1].includes(proxyHops)) throw new Error('TRUST_PROXY_HOPS must be 0 or 1.');
if (isProduction) {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required in production.');
  if (process.env.HMS_DATABASE === 'mysql') throw new Error('Production requires PostgreSQL.');
  if (!process.env.CORS_ORIGIN || corsOrigins.some(origin => {
    try { const url = new URL(origin); return url.protocol !== 'https:' || url.origin !== origin; }
    catch { return true; }
  })) throw new Error('CORS_ORIGIN must contain HTTPS origins in production.');
}

module.exports = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  proxyHops,
  jwtSecret,
  dataFile: process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'hms_database.json'),
  frontendPath: process.env.FRONTEND_PATH || path.join(__dirname, '..', '..', 'Frontend'),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  corsOrigins,
  pg: {
    connectionString: process.env.DATABASE_URL,
    sslCa: process.env.PGSSL_CA,
    sslCaPath: process.env.PGSSL_CA_PATH,
    max: Number(process.env.PG_POOL_MAX || 5),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  },
  mysql: {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE || 'hms_db'
  },
  backupDirectory: process.env.MYSQL_BACKUP_DIR || path.join(__dirname, '..', 'backups')
};

