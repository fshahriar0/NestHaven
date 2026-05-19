import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import express from 'express';
import cookieParser from 'cookie-parser';

const MONGO_URI = process.env.TEST_MONGO_URI;
const runIntegration = describe.skipIf(!MONGO_URI);

process.env.JWT_SECRET = 'test_secret_key_for_vitest';
process.env.NODE_ENV   = 'test';

const authRoutes    = (await import('../routes/authRoutes.js')).default;
const listingRoutes = (await import('../routes/listingRoutes.js')).default;
const adminRoutes   = (await import('../routes/adminRoutes.js')).default;

const app = express();
app.use(cookieParser());
app.use(express.json());
app.use('/api/v1/auth',      authRoutes);
app.use('/api/v1/listings',  listingRoutes);
app.use('/api/v1/admin',     adminRoutes);

const ADMIN_EMAIL  = 'vitest_admin@test.fi';
const SELLER_EMAIL = 'vitest_seller_adm@test.fi';
const BUYER_EMAIL  = 'vitest_buyer_adm@test.fi';
const AGENT_EMAIL  = 'vitest_agent_adm@test.fi';

let adminToken;
let sellerToken;
let buyerToken;
let sellerId;
let agentId;
let listingId;

const LISTING_BODY = {
  title:        'Vitest Admin Test Listing',
  description:  'Used for admin integration tests — created by seller, reviewed by admin.',
  type:         'sale',
  propertyType: 'house',
  price:        350000,
  location:     { address: 'Hallintokatu 1', city: 'Oulu', country: 'Finland' },
  features:     { bedrooms: 3, bathrooms: 2, area: 120 },
};

beforeAll(async () => {
  if (!MONGO_URI) return;
  await mongoose.connect(MONGO_URI);

  const User    = (await import('../models/User.js')).default;
  const Listing = (await import('../models/Listing.js')).default;
  await User.deleteMany({ email: { $in: [ADMIN_EMAIL, SELLER_EMAIL, BUYER_EMAIL, AGENT_EMAIL] } });
  await Listing.deleteMany({ title: /Vitest Admin Test Listing/ });

  // Register seller
  const sRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Admin Test Seller', email: SELLER_EMAIL, password: 'Test1234', role: 'seller' });
  sellerToken = sRes.body.token;
  sellerId    = sRes.body._id;

  // Register buyer
  const bRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Admin Test Buyer', email: BUYER_EMAIL, password: 'Test1234', role: 'buyer' });
  buyerToken = bRes.body.token;

  // Register agent (starts with agentVerificationStatus: 'pending')
  const aRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Admin Test Agent', email: AGENT_EMAIL, password: 'Test1234', role: 'agent' });
  agentId = aRes.body._id;

  // Create an admin account directly in DB (no public registration for admin)
  const admin = await User.create({
    name:          'Vitest Admin',
    email:         ADMIN_EMAIL,
    password:      'hashed_placeholder', // won't be used; we'll get a token via DB manipulation
    role:          'admin',
    emailVerified: true,
  });

  // Login via register route won't work for admin (wrong password). Sign token manually.
  const jwt = (await import('jsonwebtoken')).default;
  adminToken = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

  // Seller creates a listing
  const lRes = await request(app)
    .post('/api/v1/listings')
    .set('Authorization', `Bearer ${sellerToken}`)
    .set('Content-Type', 'application/json')
    .send({ data: JSON.stringify(LISTING_BODY) });
  listingId = lRes.body.listing._id;
});

afterAll(async () => {
  if (!MONGO_URI) return;
  const User    = (await import('../models/User.js')).default;
  const Listing = (await import('../models/Listing.js')).default;
  await User.deleteMany({ email: { $in: [ADMIN_EMAIL, SELLER_EMAIL, BUYER_EMAIL, AGENT_EMAIL] } });
  await Listing.deleteMany({ title: /Vitest Admin Test Listing/ });
});

// ── Access Control ────────────────────────────────────────────────────────────

runIntegration('Admin routes — access control', () => {
  it('non-admin user is blocked with 403', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(res.status).toBe(403);
  });

  it('unauthenticated request is blocked with 401', async () => {
    const res = await request(app).get('/api/v1/admin/stats');
    expect(res.status).toBe(401);
  });

  it('admin can access stats endpoint', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('totalUsers');
    expect(res.body).toHaveProperty('pendingListings');
  });
});

// ── Listing Moderation ────────────────────────────────────────────────────────

runIntegration('PATCH /api/v1/admin/listings/:id/approve', () => {
  it('admin can approve a pending listing', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/listings/${listingId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.listing.approvalStatus).toBe('approved');
  });

  it('approved listing is now publicly visible', async () => {
    const res = await request(app).get(`/api/v1/listings/${listingId}`);
    expect(res.status).toBe(200);
    expect(res.body.approvalStatus).toBe('approved');
  });
});

runIntegration('PATCH /api/v1/admin/listings/:id/reject', () => {
  it('admin can reject a listing', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/listings/${listingId}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Test rejection reason' });
    expect(res.status).toBe(200);
    expect(res.body.listing.approvalStatus).toBe('rejected');
  });

  it('rejected listing is not publicly visible', async () => {
    const res = await request(app).get(`/api/v1/listings/${listingId}`);
    expect(res.status).toBe(404);
  });
});

// ── Agent Verification ────────────────────────────────────────────────────────

runIntegration('PATCH /api/v1/admin/users/:id/verify and /reject', () => {
  it('admin can approve an agent', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/users/${agentId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.agentVerificationStatus).toBe('approved');
  });

  it('admin can reject an agent', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/users/${agentId}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Test rejection' });
    expect(res.status).toBe(200);
    expect(res.body.user.agentVerificationStatus).toBe('rejected');
  });
});

// ── User Management ───────────────────────────────────────────────────────────

runIntegration('GET /api/v1/admin/users', () => {
  it('admin can list users (paginated)', async () => {
    const res = await request(app)
      .get('/api/v1/admin/users?page=0&limit=10')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('content');
    expect(Array.isArray(res.body.content)).toBe(true);
    expect(res.body.content[0]).not.toHaveProperty('password');
  });

  it('admin can search users by name', async () => {
    const res = await request(app)
      .get(`/api/v1/admin/users?search=Admin Test Seller`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.content.some(u => u.email === SELLER_EMAIL)).toBe(true);
  });
});

runIntegration('PATCH /api/v1/admin/users/:id/role', () => {
  it('admin can change a user\'s role', async () => {
    const User  = (await import('../models/User.js')).default;
    const buyer = await User.findOne({ email: BUYER_EMAIL });

    const res = await request(app)
      .patch(`/api/v1/admin/users/${buyer._id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'agent' });
    expect(res.status).toBe(200);
    expect(res.body.role).toBe('agent');
  });
});
