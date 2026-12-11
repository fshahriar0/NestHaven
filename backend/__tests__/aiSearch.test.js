import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { createRequire } from 'module';
import request from 'supertest';
import express from 'express';
import mongoose from 'mongoose';

// Load CommonJS modules through Node's require so spies affect the same
// module instances that the controller uses.
const require = createRequire(import.meta.url);
const aiSearch = require('../utils/aiSearch.js');
const { buildListingFilter } = require('../controllers/listingController.js');
const listingRoutes = require('../routes/listingRoutes.js');

const app = express();
app.use(express.json());
app.use('/api/v1/listings', listingRoutes);

// Minimal fake of the Anthropic client: records the request, returns a tool call
const fakeClient = (toolInput) => {
  const create = vi.fn().mockResolvedValue({
    content: [{ type: 'tool_use', name: 'set_listing_filters', input: toolInput }],
  });
  return { client: { messages: { create } }, create };
};

describe('sanitizeFilters', () => {
  it('keeps valid filters', () => {
    expect(aiSearch.sanitizeFilters({
      type: 'rent', propertyType: 'apartment', city: 'Vaasa',
      maxPrice: 900, bedrooms: 2, amenities: ['balcony'], sort: 'price_asc',
    })).toEqual({
      type: 'rent', propertyType: 'apartment', city: 'Vaasa',
      maxPrice: 900, bedrooms: 2, amenities: ['balcony'], sort: 'price_asc',
    });
  });

  it('drops values outside the allowed lists', () => {
    expect(aiSearch.sanitizeFilters({
      type: 'lease', propertyType: 'castle', sort: 'random', amenities: ['pool', 'sauna'],
    })).toEqual({ amenities: ['sauna'] });
  });

  it('rejects city values that are not plain place names', () => {
    expect(aiSearch.sanitizeFilters({ city: '{"$ne": null}' })).toEqual({});
    expect(aiSearch.sanitizeFilters({ city: '.*' })).toEqual({});
    expect(aiSearch.sanitizeFilters({ city: 'Mäntsälä' })).toEqual({ city: 'Mäntsälä' });
  });

  it('swaps a reversed price range and ignores invalid numbers', () => {
    expect(aiSearch.sanitizeFilters({ minPrice: 500000, maxPrice: 200000 }))
      .toEqual({ minPrice: 200000, maxPrice: 500000 });
    expect(aiSearch.sanitizeFilters({ minPrice: -5, maxPrice: 'lots' })).toEqual({});
  });

  it('only accepts a sensible bedroom count', () => {
    expect(aiSearch.sanitizeFilters({ bedrooms: 3 })).toEqual({ bedrooms: 3 });
    expect(aiSearch.sanitizeFilters({ bedrooms: 2.5 })).toEqual({});
    expect(aiSearch.sanitizeFilters({ bedrooms: 99 })).toEqual({});
  });

  it('removes duplicate amenities and handles missing input', () => {
    expect(aiSearch.sanitizeFilters({ amenities: ['sauna', 'sauna'] })).toEqual({ amenities: ['sauna'] });
    expect(aiSearch.sanitizeFilters(undefined)).toEqual({});
    expect(aiSearch.sanitizeFilters('not an object')).toEqual({});
  });
});

describe('parseSearchQuery', () => {
  it('forces the filter tool and returns sanitized filters', async () => {
    const { client, create } = fakeClient({ type: 'rent', city: 'Vaasa', maxPrice: 900, extra: 'ignored' });

    const filters = await aiSearch.parseSearchQuery('flat in Vaasa under 900 a month', { client, model: 'test-model' });

    expect(filters).toEqual({ type: 'rent', city: 'Vaasa', maxPrice: 900 });
    const request = create.mock.calls[0][0];
    expect(request.model).toBe('test-model');
    expect(request.tool_choice).toEqual({ type: 'tool', name: 'set_listing_filters' });
    expect(request.messages).toEqual([{ role: 'user', content: 'flat in Vaasa under 900 a month' }]);
  });

  it('returns no filters when Claude does not call the tool', async () => {
    const client = { messages: { create: vi.fn().mockResolvedValue({ content: [{ type: 'text', text: 'hi' }] }) } };
    expect(await aiSearch.parseSearchQuery('hello', { client })).toEqual({});
  });

  it('throws when no client is configured', async () => {
    await expect(aiSearch.parseSearchQuery('anything', { client: null })).rejects.toThrow(/not configured/);
  });
});

describe('buildListingFilter', () => {
  it('maps amenities to required boolean fields', () => {
    const filter = buildListingFilter({ amenities: ['sauna', 'balcony'] });
    expect(filter['amenities.sauna']).toBe(true);
    expect(filter['amenities.balcony']).toBe(true);
  });

  it('accepts amenities as a comma-separated query string and ignores unknown ones', () => {
    const filter = buildListingFilter({ amenities: 'garden,pool' });
    expect(filter['amenities.garden']).toBe(true);
    expect(filter['amenities.pool']).toBeUndefined();
  });

  it('always limits results to approved, active, non-deleted listings', () => {
    const filter = buildListingFilter({ type: 'not-a-type' });
    expect(filter).toEqual({ status: 'active', deletedAt: null, approvalStatus: 'approved' });
  });

  it('escapes regex characters in the city', () => {
    expect(buildListingFilter({ city: 'Va.sa' })['location.city'].$regex).toBe('Va\\.sa');
  });
});

describe('POST /api/v1/listings/ai-search — input checks', () => {
  const originalKey = process.env.ANTHROPIC_API_KEY;
  afterEach(() => {
    vi.restoreAllMocks();
    if (originalKey === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = originalKey;
  });

  it('status reports unavailable without an API key', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const res = await request(app).get('/api/v1/listings/ai-search/status');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ available: false });
  });

  it('status reports available when an API key is set', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-key';
    const res = await request(app).get('/api/v1/listings/ai-search/status');
    expect(res.body).toEqual({ available: true });
  });

  it('returns 400 for an empty query', async () => {
    const res = await request(app).post('/api/v1/listings/ai-search').send({ query: '   ' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an overly long query', async () => {
    const res = await request(app).post('/api/v1/listings/ai-search').send({ query: 'a'.repeat(301) });
    expect(res.status).toBe(400);
  });

  it('returns 503 when no API key is configured', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const res = await request(app).post('/api/v1/listings/ai-search').send({ query: 'house in Turku' });
    expect(res.status).toBe(503);
  });

  it('returns 502 when the Claude API call fails', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-key';
    const spy = vi.spyOn(aiSearch, 'parseSearchQuery').mockRejectedValue(new Error('upstream error'));
    const res = await request(app).post('/api/v1/listings/ai-search').send({ query: 'house in Turku' });
    expect(res.status).toBe(502);
    expect(spy).toHaveBeenCalledWith('house in Turku');
  });
});

// Needs MongoDB: runs in CI (TEST_MONGO_URI) and locally via mongodb-memory-server
describe.skipIf(!process.env.TEST_MONGO_URI)('POST /api/v1/listings/ai-search — results', () => {
  let Listing;
  const ownerId = new mongoose.Types.ObjectId();
  const TITLE   = 'Vitest AI Search';

  beforeAll(async () => {
    Listing = require('../models/Listing.js');
    await Listing.deleteMany({ title: new RegExp(TITLE) });
    const base = {
      description: 'Listing created for AI search integration tests.',
      propertyType: 'apartment', owner: ownerId, approvalStatus: 'approved',
      location: { address: 'Hovioikeudenpuistikko 1', city: 'Vaasa' },
    };
    await Listing.create([
      { ...base, title: `${TITLE} match`,      type: 'rent', price: 850,  features: { bedrooms: 2 }, amenities: { balcony: true } },
      { ...base, title: `${TITLE} no balcony`, type: 'rent', price: 800,  features: { bedrooms: 2 }, amenities: { balcony: false } },
      { ...base, title: `${TITLE} too pricey`, type: 'rent', price: 1400, features: { bedrooms: 2 }, amenities: { balcony: true } },
      { ...base, title: `${TITLE} pending`,    type: 'rent', price: 850,  features: { bedrooms: 2 }, amenities: { balcony: true }, approvalStatus: 'pending' },
    ]);
  });

  afterAll(async () => {
    await Listing?.deleteMany({ title: new RegExp(TITLE) });
    vi.restoreAllMocks();
  });

  it('returns only approved listings that match the filters Claude produced', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-key';
    vi.spyOn(aiSearch, 'parseSearchQuery').mockResolvedValue({
      type: 'rent', city: 'Vaasa', maxPrice: 900, bedrooms: 2, amenities: ['balcony'],
    });

    const res = await request(app)
      .post('/api/v1/listings/ai-search')
      .send({ query: '2-bedroom flat for rent in Vaasa under 900 with a balcony' });

    expect(res.status).toBe(200);
    expect(res.body.filters).toMatchObject({ city: 'Vaasa', maxPrice: 900 });
    const titles = res.body.content.map((l) => l.title);
    expect(titles).toEqual([`${TITLE} match`]);
  });
});
