require('express-async-errors');
const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config/config');
const { requestLogger } = require('./middleware/logger');
const { authenticate } = require('./middleware/authMiddleware');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const apiRoutes = require('./routes');
const db = require('./database/db');

const app = express();
if (config.proxyHops) app.set('trust proxy', config.proxyHops);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// ── Global Middleware ──
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.corsOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id']
}));

// Body parsers with support for base64 OCR image payloads
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Request logger
app.use(requestLogger);

// Authentication context extractor
app.use(authenticate);

// ── Master API Routes ──
app.use('/api', apiRoutes);

// ── Serve Frontend Static Files ──
const frontendPath = path.resolve(config.frontendPath);
app.use(express.static(frontendPath));

// Fallback routing for frontend single-page navigation
app.get('/', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(frontendPath, 'dashboard.html'));
});

// API 404 handler for unmatched /api routes
app.use('/api', notFoundHandler);

// Global Error Handler
app.use(errorHandler);

// ── Server Listen ──
let server;
const start = async () => {
  await db.initializeSchema();
  await db.checkConnection();
  if (config.nodeEnv === 'production' && !(await db.getAll('users')).some(user => user.role === 'admin')) {
    throw new Error('Create the initial admin locally before starting in production.');
  }
  server = app.listen(config.port, '0.0.0.0', () => {
    console.log('\n========================================================');
    console.log('Hospital Management System — API Backend');
    console.log('========================================================');
    console.log(`HMS API listening on port ${config.port}`);
    console.log('API Health check: /api/health');
    console.log(`Database: ${process.env.HMS_DATABASE === 'mysql' ? 'MySQL' : 'PostgreSQL'}`);
    console.log('========================================================\n');
  });
};

const ready = start().catch(err => {
  console.error('[Database] Connection or schema initialization failed:', err.message);
  process.exitCode = 1;
});

async function shutdown(signal) {
  console.log(`[Server] ${signal} received; shutting down.`);
  if (server) {
    await new Promise(resolve => server.close(resolve));
  }
  await db.close();
}

process.once('SIGTERM', () => shutdown('SIGTERM').catch(error => {
  console.error('[Server] Shutdown failed:', error.message);
  process.exitCode = 1;
}));
process.once('SIGINT', () => shutdown('SIGINT').catch(error => {
  console.error('[Server] Shutdown failed:', error.message);
  process.exitCode = 1;
}));

module.exports = { app, get server() { return server; }, ready };
