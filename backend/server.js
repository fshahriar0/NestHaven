const express    = require('express');
const mongoose   = require('mongoose');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const dotenv     = require('dotenv');
const path       = require('path');
const rateLimit  = require('express-rate-limit');

dotenv.config();

// ── Startup validation ──────────────────────────────────────────────────────
if (!process.env.JWT_SECRET)  { console.error('FATAL: JWT_SECRET is not set'); process.exit(1); }
if (!process.env.MONGO_URI)   { console.error('FATAL: MONGO_URI is not set');  process.exit(1); }

const app = express();

// ── Security & logging middleware ───────────────────────────────────────────
app.use(helmet());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
  : ['http://localhost:5173', 'http://localhost:3000'];

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Static uploads (local disk fallback when Cloudinary is not configured) ──
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Rate limiting on auth routes ────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      20,
  message:  { message: 'Too many requests from this IP. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

// ── Routes ──────────────────────────────────────────────────────────────────
const authRoutes     = require('./routes/authRoutes');
const listingRoutes  = require('./routes/listingRoutes');
const enquiryRoutes  = require('./routes/enquiryRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const agentRoutes    = require('./routes/agentRoutes');
const adminRoutes    = require('./routes/adminRoutes');

app.use('/api/auth',      authLimiter, authRoutes);
app.use('/api/listings',  listingRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/agents',    agentRoutes);
app.use('/api/admin',     adminRoutes);

app.get('/', (_req, res) => res.json({ message: 'NestHaven API is running!' }));

// ── Centralised error handler ────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status  = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  if (process.env.NODE_ENV !== 'production') console.error(err.stack);
  res.status(status).json({ message });
});

// ── Database + server start ──────────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    const port = process.env.PORT || 5000;
    app.listen(port, () => console.log(`Server running on port ${port}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });
