const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

module.exports = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'medicare-hms-super-secret-key-2026',
  dataFile: process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'hms_database.json'),
  frontendPath: process.env.FRONTEND_PATH || path.join(__dirname, '..', '..', 'Frontend'),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  corsOrigin: process.env.CORS_ORIGIN || '*'
};

