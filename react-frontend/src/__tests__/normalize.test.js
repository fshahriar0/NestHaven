import { describe, it, expect } from 'vitest';
import { normalizeProperty, normalizeAgent } from '../api/normalize';

// ── normalizeProperty ────────────────────────────────────────────────────────

describe('normalizeProperty', () => {
  it('returns null for null input', () => {
    expect(normalizeProperty(null)).toBeNull();
  });

  it('converts _id to string id', () => {
    const p = { _id: { toString: () => 'abc123' }, location: {}, features: {}, amenities: {}, images: [] };
    expect(normalizeProperty(p).id).toBe('abc123');
  });

  it('flattens nested location fields', () => {
    const p = {
      _id: '1',
      location: { city: 'Helsinki', address: 'Mannerheimintie 1', postalCode: '00100', country: 'Finland' },
      features: {}, amenities: {}, images: [],
    };
    const result = normalizeProperty(p);
    expect(result.city).toBe('Helsinki');
    expect(result.address).toBe('Mannerheimintie 1');
    expect(result.postalCode).toBe('00100');
  });

  it('flattens nested features', () => {
    const p = { _id: '1', location: {}, features: { bedrooms: 3, bathrooms: 2, area: 75, floor: 4, parkingSpaces: 1 }, amenities: {}, images: [] };
    const result = normalizeProperty(p);
    expect(result.bedrooms).toBe(3);
    expect(result.bathrooms).toBe(2);
    expect(result.area).toBe(75);
  });

  it('flattens nested amenities', () => {
    const p = { _id: '1', location: {}, features: {}, amenities: { sauna: true, balcony: false, petFriendly: true }, images: [] };
    const result = normalizeProperty(p);
    expect(result.hasSauna).toBe(true);
    expect(result.hasBalcony).toBe(false);
    expect(result.isPetFriendly).toBe(true);
  });

  it('sets primaryImage to first image in array', () => {
    const p = { _id: '1', location: {}, features: {}, amenities: {}, images: ['img1.jpg', 'img2.jpg'] };
    expect(normalizeProperty(p).primaryImage).toBe('img1.jpg');
  });

  it('sets primaryImage to null when images array is empty', () => {
    const p = { _id: '1', location: {}, features: {}, amenities: {}, images: [] };
    expect(normalizeProperty(p).primaryImage).toBeNull();
  });

  it('aliases owner to agent field', () => {
    const owner = { name: 'Mikael', email: 'mikael@test.fi' };
    const p = { _id: '1', owner, location: {}, features: {}, amenities: {}, images: [] };
    expect(normalizeProperty(p).agent).toBe(owner);
  });

  it('falls back to flat fields when nested objects are absent', () => {
    const p = { _id: '1', city: 'Tampere', bedrooms: 2, hasSauna: true };
    const result = normalizeProperty(p);
    expect(result.city).toBe('Tampere');
    expect(result.bedrooms).toBe(2);
    expect(result.hasSauna).toBe(true);
  });
});

// ── normalizeAgent ───────────────────────────────────────────────────────────

describe('normalizeAgent', () => {
  it('returns null for null input', () => {
    expect(normalizeAgent(null)).toBeNull();
  });

  it('converts _id to string id', () => {
    const a = { _id: { toString: () => 'agent1' }, name: 'Agent' };
    expect(normalizeAgent(a).id).toBe('agent1');
  });

  it('preserves all other fields', () => {
    const a = { _id: '1', name: 'Liisa', email: 'liisa@test.fi', role: 'agent' };
    const result = normalizeAgent(a);
    expect(result.name).toBe('Liisa');
    expect(result.email).toBe('liisa@test.fi');
  });
});
