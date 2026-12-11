import { describe, it, expect } from 'vitest';
import { toFilterState, describeFilters, toSearchParams, filtersFromParams, buildAssistantReply } from '../api/aiSearch';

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

describe('toSearchParams / filtersFromParams', () => {
  it('round-trips filters through the URL', () => {
    const f = { ...EMPTY, type: 'rent', city: 'Vaasa', maxPrice: '900', bedrooms: '2', amenities: ['balcony', 'sauna'], sort: 'price_asc' };
    const params = toSearchParams(f);
    expect(params.toString()).toBe('type=rent&city=Vaasa&maxPrice=900&bedrooms=2&amenities=balcony%2Csauna&sort=price_asc');
    expect(filtersFromParams(params, EMPTY)).toEqual(f);
  });

  it('supports the legacy category parameter', () => {
    expect(filtersFromParams(new URLSearchParams('category=villa'), EMPTY).propertyType).toBe('villa');
  });
});

describe('buildAssistantReply', () => {
  it('reports the real match count and links to the filtered list', () => {
    const r = buildAssistantReply({ filters: { type: 'rent', city: 'Vaasa', maxPrice: 900 }, totalElements: 3 });
    expect(r.text).toBe('I searched for: For rent · Vaasa · Up to €900. 3 listings match.');
    expect(r.action).toEqual({ label: 'View listings', to: '/properties?type=rent&city=Vaasa&maxPrice=900' });
  });

  it('uses singular wording for one result', () => {
    const r = buildAssistantReply({ filters: { city: 'Oulu' }, totalElements: 1 });
    expect(r.text).toContain('1 listing matches.');
    expect(r.action.label).toBe('View listing');
  });

  it('says so honestly when nothing matches', () => {
    expect(buildAssistantReply({ filters: { city: 'Oulu' }, totalElements: 0 }).text).toContain('No current listings match');
  });

  it('explains what it can search when no filters were found', () => {
    const r = buildAssistantReply({ filters: {}, totalElements: 40 });
    expect(r.text).toMatch(/couldn't pick out specific search criteria/);
    expect(r.action.to).toBe('/properties');
  });
});
