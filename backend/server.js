const Sentry       = require('@sentry/node');
const express      = require('express');
const mongoose     = require('mongoose');
const cors         = require('cors');
const helmet       = require('helmet');
const morgan       = require('morgan');
const dotenv       = require('dotenv');
const path         = require('path');
const rateLimit    = require('express-rate-limit');
const cookieParser = require('cookie-parser');

dotenv.config();

// ── Startup validation ──────────────────────────────────────────────────────
if (!process.env.JWT_SECRET)  { console.error('FATAL: JWT_SECRET is not set'); process.exit(1); }
if (!process.env.MONGO_URI)   { console.error('FATAL: MONGO_URI is not set');  process.exit(1); }
if (process.env.NODE_ENV === 'production' && !process.env.CORS_ORIGIN) {
  console.error('FATAL: CORS_ORIGIN is not set in production. Set it to your Vercel frontend URL.');
  process.exit(1);
}
if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_URL) {
  console.error('FATAL: CLIENT_URL is not set in production. Set it to your Vercel frontend URL.');
  process.exit(1);
}

// ── Sentry (must be initialised before any other require) ──────────────────
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn:              process.env.SENTRY_DSN,
    environment:      process.env.NODE_ENV || 'development',
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1.0,
  });
}

const app = express();

// Trust Render/Vercel reverse proxy so express-rate-limit reads the real client IP
app.set('trust proxy', 1);

// ── Security & logging middleware ───────────────────────────────────────────
app.use(helmet());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
  : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000'];

// Allow Vercel preview deployments (*.vercel.app) when a VERCEL_TEAM is configured,
// or unconditionally in non-production so developers can test preview URLs locally.
const vercelPreviewPattern = process.env.VERCEL_PREVIEW_PATTERN
  ? new RegExp(process.env.VERCEL_PREVIEW_PATTERN)
  : null;

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, true);
    if (vercelPreviewPattern && vercelPreviewPattern.test(origin)) return cb(null, true);
    cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

app.use(cookieParser());
// JSON body limit tightened — images travel via multipart (multer), not JSON
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ── Static uploads (local disk fallback when Cloudinary is not configured) ──
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Rate limiting ────────────────────────────────────────────────────────────

const enquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max:      10,
  message:  { message: 'Too many enquiries sent. Please try again in an hour.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

// ── Routes (/api/v1) ─────────────────────────────────────────────────────────
const { warmTransporter } = require('./utils/sendEmail');
const authRoutes     = require('./routes/authRoutes');
const listingRoutes  = require('./routes/listingRoutes');
const enquiryRoutes  = require('./routes/enquiryRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const agentRoutes    = require('./routes/agentRoutes');
const adminRoutes    = require('./routes/adminRoutes');

app.use('/api/v1/auth',      authRoutes);
app.use('/api/v1/listings',  listingRoutes);
app.use('/api/v1/enquiries', enquiryLimiter, enquiryRoutes);
app.use('/api/v1/favorites', favoriteRoutes);
app.use('/api/v1/agents',    agentRoutes);
app.use('/api/v1/admin',     adminRoutes);

app.get('/', (_req, res) => res.json({ message: 'NestHaven API v1 is running!' }));

// Render uses this URL for health checks — must reflect real service state.
// readyState 1 = connected; anything else means the DB is unavailable.
app.get('/health', (_req, res) => {
  const dbState = mongoose.connection.readyState; // 0=disconnected 1=connected 2=connecting 3=disconnecting
  if (dbState !== 1) {
    return res.status(503).json({
      status:    'degraded',
      db:        'disconnected',
      uptime:    process.uptime(),
      timestamp: new Date().toISOString(),
    });
  }
  res.json({
    status:    'ok',
    db:        'connected',
    uptime:    process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// ── Centralised error handler ────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status  = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  if (process.env.NODE_ENV !== 'production') console.error(err.stack);
  if (process.env.SENTRY_DSN && status >= 500) Sentry.captureException(err);
  res.status(status).json({ message });
});

// ── Database + server start ──────────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    warmTransporter(); // verify SMTP credentials at boot — logs success or failure
    const port = process.env.PORT || 5000;
    app.listen(port, () => console.log(`Server running on port ${port}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });
