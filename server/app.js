/** The Express app, without starting a server or connecting to the database. */
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { rateLimit } = require('express-rate-limit');
const { allowedOrigins, demoLogin, isProduction, rateLimits } = require('./config');
const consumerUrl = require('./utils/consumerUrl');

const app = express();
app.disable('x-powered-by');
// Render puts one proxy in front of the app. Without this, all users would share one rate limit.
if (isProduction) app.set('trust proxy', 1);

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'OK' : 'UNAVAILABLE',
    database: connected ? 'connected' : 'disconnected',
    demoLogin
  });
});

// Older QR codes point here.
app.get('/verify/:batchId', (req, res) => res.redirect(consumerUrl(req.params.batchId)));

app.use(cors({ origin: allowedOrigins, credentials: true }));

// The session cookie is sent from any site, so other sites must not be able to make changes with it.
app.use((req, res, next) => {
  const { origin } = req.headers;
  if (origin && !['GET', 'HEAD'].includes(req.method) && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ success: false, message: 'This website may not use the API' });
  }
  next();
});

app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));

const limit = (max, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message }
  });

app.use('/api', limit(rateLimits.all, 'Too many requests. Try again later.'));
app.use(['/api/user/challenge', '/api/user/login', '/api/user/register'], limit(rateLimits.signIn, 'Too many sign-in attempts. Try again later.'));

app.use('/api/user', require('./routes/userRoutes'));
app.use('/api/batch', require('./routes/batchRoutes'));
app.use('/api/transaction', require('./routes/transactionRoutes'));
app.use('/api/qr', require('./routes/qrRoutes'));

app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

app.use((err, req, res, next) => {
  let status = err.status || 500;
  let { message } = err;
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    status = 400;
    message = err.name === 'CastError' ? `${err.path} is not valid` : message;
  } else if (err.name === 'MulterError') {
    status = 400;
  } else if (err.code === 11000) {
    status = 409;
    message = 'This record already exists';
  }
  if (status >= 500) {
    console.error(`${req.method} ${req.path}:`, err);
    message = 'Something went wrong. Try again later.';
  }
  res.status(status).json({ success: false, message });
});

module.exports = app;
