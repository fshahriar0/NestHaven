import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import express from 'express';
import cookieParser from 'cookie-parser';

const MONGO_URI = process.env.TEST_MONGO_URI;
const runIntegration = describe.skipIf(!MONGO_URI);

process.env.JWT_SECRET = 'test_secret_key_for_vitest';
process.env.NODE_ENV   = 'test';

const authRoutes     = (await import('../routes/authRoutes.js')).default;
const listingRoutes  = (await import('../routes/listingRoutes.js')).default;
const favoriteRoutes = (await import('../routes/favoriteRoutes.js')).default;

const app = express();
app.use(cookieParser());
app.use(express.json());
app.use('/api/v1/auth',      authRoutes);
app.use('/api/v1/listings',  listingRoutes);
app.use('/api/v1/favorites', favoriteRoutes);

const SELLER_EMAIL = 'vitest_seller_fav@test.fi';
const BUYER_EMAIL  = 'vitest_buyer_fav@test.fi';

let sellerToken;
let buyerToken;
let listingId;

const LISTING_BODY = {
  title:        'Vitest Favorite Listing',
  description:  'Used for favorite integration tests — nice sunny apartment.',
  type:         'sale',
  propertyType: 'apartment',
  price:        195000,
  location:     { address: 'Suosikkikatu 5', city: 'Turku', country: 'Finland' },
  features:     { bedrooms: 2, bathrooms: 1, area: 58 },
};

beforeAll(async () => {
  if (!MONGO_URI) return;
  await mongoose.connect(MONGO_URI);

  const User     = (await import('../models/User.js')).default;
  const Listing  = (await import('../models/Listing.js')).default;
  const Favorite = (await import('../models/Favorite.js')).default;

  await User.deleteMany({ email: { $in: [SELLER_EMAIL, BUYER_EMAIL] } });
  await Listing.deleteMany({ title: /Vitest Favorite Listing/ });

  // Register seller and buyer
  const sRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Fav Seller', email: SELLER_EMAIL, password: 'Test1234', role: 'seller' });
  sellerToken = sRes.body.token;

  const bRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Fav Buyer', email: BUYER_EMAIL, password: 'Test1234', role: 'buyer' });
  buyerToken = bRes.body.token;

  // Create and approve a listing
  const lRes = await request(app)
    .post('/api/v1/listings')
    .set('Authorization', `Bearer ${sellerToken}`)
    .set('Content-Type', 'application/json')
    .send({ data: JSON.stringify(LISTING_BODY) });
  listingId = lRes.body._id;
  await Listing.findByIdAndUpdate(listingId, { approvalStatus: 'approved' });

  // Clean up any leftover favorites
  await Favorite.deleteMany({ listing: listingId });
});

afterAll(async () => {
  if (!MONGO_URI) return;
  const User     = (await import('../models/User.js')).default;
  const Listing  = (await import('../models/Listing.js')).default;
  const Favorite = (await import('../models/Favorite.js')).default;
  await Favorite.deleteMany({ listing: listingId });
  await User.deleteMany({ email: { $in: [SELLER_EMAIL, BUYER_EMAIL] } });
  await Listing.deleteMany({ title: /Vitest Favorite Listing/ });
  await mongoose.disconnect();
});

// ── Toggle Favorite ───────────────────────────────────────────────────────────

runIntegration('POST /api/v1/favorites/:listingId — toggle', () => {
  it('buyer can add a listing to favorites — returns 201 favorited:true', async () => {
    const res = await request(app)
      .post(`/api/v1/favorites/${listingId}`)
      .set('Authorization', `Bearer ${buyerToken}`);

    expect(res.status).toBe(201);
    expect(res.body.favorited).toBe(true);
  });

  it('toggling again removes the favorite — returns 200 favorited:false', async () => {
    const res = await request(app)
      .post(`/api/v1/favorites/${listingId}`)
      .set('Authorization', `Bearer ${buyerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.favorited).toBe(false);
  });

  it('adding back succeeds — list has one entry', async () => {
    await request(app)
      .post(`/api/v1/favorites/${listingId}`)
      .set('Authorization', `Bearer ${buyerToken}`);

    const res = await request(app)
      .get('/api/v1/favorites')
      .set('Authorization', `Bearer ${buyerToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
    expect(res.body[0]._id).toBe(listingId);
    expect(res.body[0].favorited).toBe(true);
  });

  it('returns 401 without authentication', async () => {
    const res = await request(app).post(`/api/v1/favorites/${listingId}`);
    expect(res.status).toBe(401);
  });

  it('returns 404 for a non-existent listing', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .post(`/api/v1/favorites/${fakeId}`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(res.status).toBe(404);
  });
});

// ── Get Favorites ─────────────────────────────────────────────────────────────

runIntegration('GET /api/v1/favorites', () => {
  it('returns array of favorited listing objects for authenticated user', async () => {
    const res = await request(app)
      .get('/api/v1/favorites')
      .set('Authorization', `Bearer ${buyerToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    if (res.body.length > 0) {
      expect(res.body[0]).toHaveProperty('title');
      expect(res.body[0]).toHaveProperty('favorited', true);
    }
  });

  it('seller with no favorites gets empty array', async () => {
    const res = await request(app)
      .get('/api/v1/favorites')
      .set('Authorization', `Bearer ${sellerToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/favorites');
    expect(res.status).toBe(401);
  });
});
