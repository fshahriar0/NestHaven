import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';

// Integration tests require a running MongoDB instance.
// In CI, TEST_MONGO_URI is provided via the MongoDB service container.
// Locally: set TEST_MONGO_URI=mongodb://127.0.0.1:27017/nesthaven_test to run them.
const MONGO_URI = process.env.TEST_MONGO_URI;
const runIntegration = describe.skipIf(!MONGO_URI);

process.env.JWT_SECRET   = 'test_secret_key_for_vitest';
process.env.NODE_ENV     = 'test';
process.env.MONGO_URI    = MONGO_URI || 'mongodb://127.0.0.1:27017/nesthaven_test';

const authRoutes    = (await import('../routes/authRoutes.js')).default;
const listingRoutes = (await import('../routes/listingRoutes.js')).default;

const app = express();
app.use(cookieParser());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use('/api/v1/auth',     authRoutes);
app.use('/api/v1/listings', listingRoutes);

let token;
let cookie;

const AUTH_TEST_EMAILS = ['vitest_buyer@test.fi', 'vitest_short@test.fi'];

beforeAll(async () => {
  if (!MONGO_URI) return;
  await mongoose.connect(MONGO_URI);
  const User = (await import('../models/User.js')).default;
  await User.deleteMany({ email: { $in: AUTH_TEST_EMAILS } });
});

afterAll(async () => {
  if (!MONGO_URI) return;
  const User = (await import('../models/User.js')).default;
  await User.deleteMany({ email: { $in: AUTH_TEST_EMAILS } });
});

// ── Registration ─────────────────────────────────────────────────────────────

runIntegration('POST /api/v1/auth/register', () => {
  it('creates a new buyer account and sets refresh cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Vitest User', email: 'vitest_buyer@test.fi', password: 'Test1234', role: 'buyer' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.role).toBe('buyer');
    expect(res.headers['set-cookie']).toBeDefined();

    token  = res.body.token;
    cookie = res.headers['set-cookie'];
  });

  it('returns 200 with no token for duplicate email (enumeration prevention)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Dup', email: 'vitest_buyer@test.fi', password: 'Test1234', role: 'buyer' });
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty('token');
    expect(res.body).toHaveProperty('message');
  });

  it('rejects short password with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Short', email: 'vitest_short@test.fi', password: '123', role: 'buyer' });
    expect(res.status).toBe(400);
  });

  it('rejects invalid email with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Bad', email: 'not-an-email', password: 'Test1234', role: 'buyer' });
    expect(res.status).toBe(400);
  });
});

// ── Login ─────────────────────────────────────────────────────────────────────

runIntegration('POST /api/v1/auth/login', () => {
  it('returns access token + sets refresh cookie on valid credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'vitest_buyer@test.fi', password: 'Test1234' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.headers['set-cookie']).toBeDefined();
    token  = res.body.token;
    cookie = res.headers['set-cookie'];
  });

  it('returns 401 on wrong password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'vitest_buyer@test.fi', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  it('returns 401 on unknown email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@test.fi', password: 'Test1234' });
    expect(res.status).toBe(401);
  });
});

// ── Refresh ───────────────────────────────────────────────────────────────────

runIntegration('POST /api/v1/auth/refresh', () => {
  it('issues new access token when valid refresh cookie is present', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
  });

  it('returns 401 when no refresh cookie', async () => {
    const res = await request(app).post('/api/v1/auth/refresh');
    expect(res.status).toBe(401);
  });
});

// ── Protected profile ─────────────────────────────────────────────────────────

runIntegration('GET /api/v1/auth/profile', () => {
  it('returns user data when authenticated', async () => {
    const res = await request(app)
      .get('/api/v1/auth/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('email', 'vitest_buyer@test.fi');
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/auth/profile');
    expect(res.status).toBe(401);
  });
});

// ── Listings (auth-gated) ─────────────────────────────────────────────────────

runIntegration('POST /api/v1/listings', () => {
  it('rejects buyer creating a listing with 403', async () => {
    const fd = new (await import('form-data')).default();
    fd.append('data', JSON.stringify({
      title: 'Test', description: 'Desc', type: 'sale',
      propertyType: 'apartment', price: 100000,
      location: { address: 'Addr', city: 'Helsinki' },
    }));
    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${token}`)
      .set(fd.getHeaders())
      .send(fd.getBuffer());
    expect(res.status).toBe(403);
  });
});
