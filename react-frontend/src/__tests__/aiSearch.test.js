import { describe, it, expect } from 'vitest';
import { toFilterState, describeFilters } from '../api/aiSearch';

const EMPTY = {
  type: '', propertyType: '', city: '',
  minPrice: '', maxPrice: '', bedrooms: '', amenities: [], sort: 'newest',
};

describe('toFilterState', () => {
  it('maps AI filters onto the page filter state', () => {
    expect(toFilterState({ type: 'rent', city: 'Vaasa', maxPrice: 900, bedrooms: 2, amenities: ['balcony'] }, EMPTY))
      .toEqual({ ...EMPTY, type: 'rent', city: 'Vaasa', maxPrice: '900', bedrooms: '2', amenities: ['balcony'] });
  });

  it('resets fields the AI did not set', () => {
    expect(toFilterState({}, EMPTY)).toEqual(EMPTY);
  });

  it('keeps a requested sort order', () => {
    expect(toFilterState({ sort: 'price_asc' }, EMPTY).sort).toBe('price_asc');
  });
});

describe('describeFilters', () => {
  it('builds readable chips', () => {
    expect(describeFilters({
      type: 'rent', propertyType: 'apartment', city: 'Vaasa', maxPrice: 900, bedrooms: 2, amenities: ['balcony', 'petFriendly'],
    })).toEqual(['For rent', 'Apartment', 'Vaasa', 'Up to €900', '2+ bedrooms', 'Balcony', 'Pet-friendly']);
  });

  it('shows a price range and singular bedroom', () => {
    const chips = describeFilters({ minPrice: 200000, maxPrice: 300000, bedrooms: 1 });
    expect(chips[0]).toMatch(/^€200\s000 – €300\s000$/);
    expect(chips[1]).toBe('1+ bedroom');
  });

  it('returns no chips for empty filters', () => {
    expect(describeFilters({})).toEqual([]);
  });
});
