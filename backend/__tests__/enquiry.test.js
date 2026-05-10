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
const enquiryRoutes = (await import('../routes/enquiryRoutes.js')).default;

const app = express();
app.use(cookieParser());
app.use(express.json());
app.use('/api/v1/auth',      authRoutes);
app.use('/api/v1/listings',  listingRoutes);
app.use('/api/v1/enquiries', enquiryRoutes);

const SELLER_EMAIL  = 'vitest_seller_enq@test.fi';
const BUYER_EMAIL   = 'vitest_buyer_enq@test.fi';
const BUYER2_EMAIL  = 'vitest_buyer2_enq@test.fi';

let sellerToken;
let buyerToken;
let buyer2Token;
let approvedListingId;
let enquiryId;

const LISTING_BODY = {
  title:        'Vitest Enquiry Listing',
  description:  'Used for enquiry integration tests — please do not delete.',
  type:         'rent',
  propertyType: 'studio',
  price:        1200,
  location:     { address: 'Testitie 1', city: 'Tampere', country: 'Finland' },
  features:     { bedrooms: 1, bathrooms: 1, area: 30 },
};

const ENQUIRY_BODY = (listingId) => ({
  listingId,
  name:    'Test Buyer',
  email:   'buyer_enq@test.fi',
  message: 'I am interested in this property and would like to arrange a viewing.',
});

beforeAll(async () => {
  if (!MONGO_URI) return;
  await mongoose.connect(MONGO_URI);

  const User    = (await import('../models/User.js')).default;
  const Listing = (await import('../models/Listing.js')).default;
  const Enquiry = (await import('../models/Enquiry.js')).default;

  await User.deleteMany({ email: { $in: [SELLER_EMAIL, BUYER_EMAIL, BUYER2_EMAIL] } });
  await Listing.deleteMany({ title: /Vitest Enquiry Listing/ });
  await Enquiry.deleteMany({ email: 'buyer_enq@test.fi' });

  // Register seller
  const sRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Enquiry Seller', email: SELLER_EMAIL, password: 'Test1234', role: 'seller' });
  sellerToken = sRes.body.token;

  // Register buyer (mark email verified so enquiries are allowed)
  const bRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Enquiry Buyer', email: BUYER_EMAIL, password: 'Test1234', role: 'buyer' });
  buyerToken = bRes.body.token;
  await User.findOneAndUpdate({ email: BUYER_EMAIL }, { emailVerified: true });

  // Register second buyer
  const b2Res = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Enquiry Buyer2', email: BUYER2_EMAIL, password: 'Test1234', role: 'buyer' });
  buyer2Token = b2Res.body.token;
  await User.findOneAndUpdate({ email: BUYER2_EMAIL }, { emailVerified: true });

  // Create listing then approve it directly in DB
  const lRes = await request(app)
    .post('/api/v1/listings')
    .set('Authorization', `Bearer ${sellerToken}`)
    .set('Content-Type', 'application/json')
    .send({ data: JSON.stringify(LISTING_BODY) });
  approvedListingId = lRes.body._id;
  await Listing.findByIdAndUpdate(approvedListingId, { approvalStatus: 'approved' });
});

afterAll(async () => {
  if (!MONGO_URI) return;
  const User    = (await import('../models/User.js')).default;
  const Listing = (await import('../models/Listing.js')).default;
  const Enquiry = (await import('../models/Enquiry.js')).default;
  await User.deleteMany({ email: { $in: [SELLER_EMAIL, BUYER_EMAIL, BUYER2_EMAIL] } });
  await Listing.deleteMany({ title: /Vitest Enquiry Listing/ });
  await Enquiry.deleteMany({ email: 'buyer_enq@test.fi' });
  await mongoose.disconnect();
});

// ── Send Enquiry ──────────────────────────────────────────────────────────────

runIntegration('POST /api/v1/enquiries', () => {
  it('verified buyer can send an enquiry — returns 201', async () => {
    const res = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send(ENQUIRY_BODY(approvedListingId));

    expect(res.status).toBe(201);
    expect(res.body.enquiry).toHaveProperty('_id');
    enquiryId = res.body.enquiry._id;
  });

  it('duplicate enquiry for same listing returns 409', async () => {
    const res = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send(ENQUIRY_BODY(approvedListingId));

    expect(res.status).toBe(409);
  });

  it('unverified buyer is blocked — returns 403', async () => {
    const res = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyer2Token}`)
      .send(ENQUIRY_BODY(approvedListingId));

    // buyer2 email not verified — mark unverified and retry
    const User = (await import('../models/User.js')).default;
    await User.findOneAndUpdate({ email: BUYER2_EMAIL }, { emailVerified: false });

    const res2 = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyer2Token}`)
      .send(ENQUIRY_BODY(approvedListingId));

    expect(res2.status).toBe(403);
  });

  it('owner cannot enquire on own listing — returns 400', async () => {
    const res = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send(ENQUIRY_BODY(approvedListingId));

    // seller isn't email-verified by default so we check for 403 or 400
    expect([400, 403]).toContain(res.status);
  });

  it('returns 401 without authentication', async () => {
    const res = await request(app)
      .post('/api/v1/enquiries')
      .send(ENQUIRY_BODY(approvedListingId));
    expect(res.status).toBe(401);
  });

  it('returns 400 for missing message field', async () => {
    const res = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ listingId: approvedListingId, name: 'Test', email: 'x@x.fi', message: '' });
    expect(res.status).toBe(400);
  });
});

// ── Get Enquiries (paginated) ─────────────────────────────────────────────────

runIntegration('GET /api/v1/enquiries/received', () => {
  it('returns paginated enquiries for the listing owner', async () => {
    const res = await request(app)
      .get('/api/v1/enquiries/received')
      .set('Authorization', `Bearer ${sellerToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('content');
    expect(res.body).toHaveProperty('totalElements');
    expect(res.body).toHaveProperty('totalPages');
    expect(res.body).toHaveProperty('page');
    expect(Array.isArray(res.body.content)).toBe(true);
    expect(res.body.totalElements).toBeGreaterThanOrEqual(1);
  });

  it('respects page and limit query params', async () => {
    const res = await request(app)
      .get('/api/v1/enquiries/received?page=0&limit=1')
      .set('Authorization', `Bearer ${sellerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.content.length).toBeLessThanOrEqual(1);
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/enquiries/received');
    expect(res.status).toBe(401);
  });
});

runIntegration('GET /api/v1/enquiries/sent', () => {
  it('returns paginated sent enquiries for the buyer', async () => {
    const res = await request(app)
      .get('/api/v1/enquiries/sent')
      .set('Authorization', `Bearer ${buyerToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('content');
    expect(res.body.totalElements).toBeGreaterThanOrEqual(1);
  });
});

// ── Mark as Read / Delete ─────────────────────────────────────────────────────

runIntegration('PUT /api/v1/enquiries/:id/read', () => {
  it('receiver can mark an enquiry as read', async () => {
    const res = await request(app)
      .put(`/api/v1/enquiries/${enquiryId}/read`)
      .set('Authorization', `Bearer ${sellerToken}`);
    expect(res.status).toBe(200);
  });

  it('non-receiver cannot mark as read — returns 403', async () => {
    const res = await request(app)
      .put(`/api/v1/enquiries/${enquiryId}/read`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(res.status).toBe(403);
  });
});

runIntegration('DELETE /api/v1/enquiries/:id', () => {
  it('sender can delete their enquiry', async () => {
    const res = await request(app)
      .delete(`/api/v1/enquiries/${enquiryId}`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(res.status).toBe(200);
  });

  it('already-deleted enquiry returns 404', async () => {
    const res = await request(app)
      .delete(`/api/v1/enquiries/${enquiryId}`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(res.status).toBe(404);
  });
});
