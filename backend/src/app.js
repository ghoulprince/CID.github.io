const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('express-async-errors');

const logger = require('./utils/logger');
const { errorHandler } = require('./middleware/errorHandler');
const { requestLogger } = require('./middleware/requestLogger');

// Import routes
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const casesRoutes = require('./routes/cases');
const peopleRoutes = require('./routes/people');
const organizationsRoutes = require('./routes/organizations');
const intelligenceRoutes = require('./routes/intelligence');
const evidenceRoutes = require('./routes/evidence');
const personnelRoutes = require('./routes/personnel');
const ciRoutes = require('./routes/ci');
const ucRoutes = require('./routes/uc');
const mapRoutes = require('./routes/map');
const tipsRoutes = require('./routes/tips');
const searchRoutes = require('./routes/search');
const auditRoutes = require('./routes/audit');
const notificationsRoutes = require('./routes/notifications');
const tagsRoutes = require('./routes/tags');
const swaggerRoutes = require('./routes/swagger');

const app = express();

// Security Middleware
app.use(helmet());

// CORS Configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: process.env.CORS_CREDENTIALS === 'true',
  optionsSuccessStatus: 200
}));

// Rate Limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later'
});
app.use('/api/', limiter);

// Body Parser
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Request Logging
app.use(requestLogger);

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/cases', casesRoutes);
app.use('/api/people', peopleRoutes);
app.use('/api/organizations', organizationsRoutes);
app.use('/api/intelligence', intelligenceRoutes);
app.use('/api/evidence', evidenceRoutes);
app.use('/api/personnel', personnelRoutes);
app.use('/api/ci', ciRoutes);
app.use('/api/uc', ucRoutes);
app.use('/api/map', mapRoutes);
app.use('/api/tips', tipsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/tags', tagsRoutes);

// Swagger Documentation
app.use('/api/docs', swaggerRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`,
    timestamp: new Date().toISOString()
  });
});

// Error Handler (must be last)
app.use(errorHandler);

module.exports = app;
