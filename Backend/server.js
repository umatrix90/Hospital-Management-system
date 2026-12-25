require('express-async-errors');
const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const config = require('./config/config');
const { requestLogger } = require('./middleware/logger');
const { authenticate } = require('./middleware/authMiddleware');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const apiRoutes = require('./routes');
const db = require('./database/db');

const app = express();

// ── Global Middleware ──
app.use(cors({
  origin: config.corsOrigin,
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
const server = http.createServer(app);
db.checkConnection().then(() => server.listen(config.port, () => {
  console.log('\n========================================================');
  console.log(`🏥 MediCare General Hospital — HMS Backend Server`);
  console.log('========================================================');
  console.log(`🚀 Server Running at:  http://localhost:${config.port}`);
  console.log(`💻 Frontend UI at:     http://localhost:${config.port}/`);
  console.log(`📊 API Health check:   http://localhost:${config.port}/api/health`);
  console.log(`📂 Database Storage:   MySQL / ${config.mysql.database}`);
  console.log('========================================================\n');
})).catch(err => {
  console.error('[Database] MySQL connection failed:', err.message);
  process.exitCode = 1;
});

module.exports = { app, server };
