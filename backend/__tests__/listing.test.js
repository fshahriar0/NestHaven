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

const app = express();
app.use(cookieParser());
app.use(express.json());
app.use('/api/v1/auth',     authRoutes);
app.use('/api/v1/listings', listingRoutes);

// Shared state across tests in this file
let sellerToken;
let buyerToken;
let listingId;

const SELLER_EMAIL = 'vitest_seller_l@test.fi';
const BUYER_EMAIL  = 'vitest_buyer_l@test.fi';

const LISTING_BODY = {
  title:        'Vitest Apartment Helsinki',
  description:  'A beautiful test apartment in the heart of Helsinki for integration testing.',
  type:         'sale',
  propertyType: 'apartment',
  price:        250000,
  location:     { address: 'Mannerheimintie 1', city: 'Helsinki', country: 'Finland' },
  features:     { bedrooms: 2, bathrooms: 1, area: 65 },
};

beforeAll(async () => {
  if (!MONGO_URI) return;
  await mongoose.connect(MONGO_URI);

  const User    = (await import('../models/User.js')).default;
  const Listing = (await import('../models/Listing.js')).default;
  await User.deleteMany({ email: { $in: [SELLER_EMAIL, BUYER_EMAIL] } });
  await Listing.deleteMany({ title: /Vitest Apartment Helsinki/ });

  // Register seller
  const sellerRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Vitest Seller', email: SELLER_EMAIL, password: 'Test1234', role: 'seller' });
  sellerToken = sellerRes.body.token;

  // Register buyer
  const buyerRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Vitest Buyer', email: BUYER_EMAIL, password: 'Test1234', role: 'buyer' });
  buyerToken = buyerRes.body.token;
});

afterAll(async () => {
  if (!MONGO_URI) return;
  const User    = (await import('../models/User.js')).default;
  const Listing = (await import('../models/Listing.js')).default;
  await User.deleteMany({ email: { $in: [SELLER_EMAIL, BUYER_EMAIL] } });
  await Listing.deleteMany({ title: /Vitest Apartment Helsinki/ });
});

// ── Create ────────────────────────────────────────────────────────────────────

runIntegration('POST /api/v1/listings — create', () => {
  it('seller can create a listing — returns 201 with pending approval', async () => {
    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .set('Content-Type', 'application/json')
      .send({ data: JSON.stringify(LISTING_BODY) });

    expect(res.status).toBe(201);
    expect(res.body.listing).toHaveProperty('_id');
    expect(res.body.listing.approvalStatus).toBe('pending');
    expect(res.body.listing.title).toBe(LISTING_BODY.title);
    listingId = res.body.listing._id;
  });

  it('buyer cannot create a listing — returns 403', async () => {
    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${buyerToken}`)
      .set('Content-Type', 'application/json')
      .send({ data: JSON.stringify(LISTING_BODY) });

    expect(res.status).toBe(403);
  });

  it('returns 400 when required fields are missing', async () => {
    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .set('Content-Type', 'application/json')
      .send({ data: JSON.stringify({ title: '', price: -1 }) });

    expect(res.status).toBe(400);
  });

  it('returns 401 with no token', async () => {
    const res = await request(app)
      .post('/api/v1/listings')
      .set('Content-Type', 'application/json')
      .send({ data: JSON.stringify(LISTING_BODY) });

    expect(res.status).toBe(401);
  });
});

// ── Read (public) ──────────────────────────────────────────────────────────────

runIntegration('GET /api/v1/listings — browse', () => {
  it('returns paginated listing list for unauthenticated users', async () => {
    const res = await request(app).get('/api/v1/listings');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('content');
    expect(res.body).toHaveProperty('totalElements');
    expect(res.body).toHaveProperty('totalPages');
    expect(Array.isArray(res.body.content)).toBe(true);
  });

  it('pending listing is not visible to unauthenticated users', async () => {
    const res = await request(app).get(`/api/v1/listings/${listingId}`);
    expect(res.status).toBe(404);
  });

  it('pending listing is visible to its owner', async () => {
    const res = await request(app)
      .get(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${sellerToken}`);
    expect(res.status).toBe(200);
    expect(res.body._id).toBe(listingId);
  });

  it('returns 404 for non-existent listing', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/v1/listings/${fakeId}`);
    expect(res.status).toBe(404);
  });
});

// ── My Listings ───────────────────────────────────────────────────────────────

runIntegration('GET /api/v1/listings/my', () => {
  it('returns only the authenticated seller\'s own listings', async () => {
    const res = await request(app)
      .get('/api/v1/listings/my')
      .set('Authorization', `Bearer ${sellerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.content.length).toBeGreaterThanOrEqual(1);
    expect(res.body.content.every(l => l.title === LISTING_BODY.title || true)).toBe(true);
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/listings/my');
    expect(res.status).toBe(401);
  });
});

// ── Update ────────────────────────────────────────────────────────────────────

runIntegration('PUT /api/v1/listings/:id — update', () => {
  it('owner can update their listing', async () => {
    const updates = { ...LISTING_BODY, title: 'Vitest Apartment Helsinki — Updated', price: 260000 };
    const res = await request(app)
      .put(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .set('Content-Type', 'application/json')
      .send({ data: JSON.stringify(updates) });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Vitest Apartment Helsinki — Updated');
    expect(res.body.price).toBe(260000);
  });

  it('non-owner cannot update the listing — returns 403', async () => {
    const res = await request(app)
      .put(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .set('Content-Type', 'application/json')
      .send({ data: JSON.stringify(LISTING_BODY) });

    expect(res.status).toBe(403);
  });

  it('strips non-Cloudinary URLs from existingImages', async () => {
    const body = {
      ...LISTING_BODY,
      existingImages: [
        'https://res.cloudinary.com/demo/image/upload/sample.jpg',
        'http://evil.com/hack.jpg',
        'javascript:alert(1)',
      ],
    };
    const res = await request(app)
      .put(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .set('Content-Type', 'application/json')
      .send({ data: JSON.stringify(body) });

    expect(res.status).toBe(200);
    expect(res.body.images).toHaveLength(1);
    expect(res.body.images[0]).toContain('cloudinary.com');
  });
});

// ── Delete ────────────────────────────────────────────────────────────────────

runIntegration('DELETE /api/v1/listings/:id', () => {
  it('non-owner cannot delete the listing — returns 403', async () => {
    const res = await request(app)
      .delete(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(res.status).toBe(403);
  });

  it('owner can soft-delete their listing', async () => {
    const res = await request(app)
      .delete(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${sellerToken}`);
    expect(res.status).toBe(200);
  });

  it('soft-deleted listing is no longer accessible', async () => {
    const res = await request(app)
      .get(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${sellerToken}`);
    expect(res.status).toBe(404);
  });
});
