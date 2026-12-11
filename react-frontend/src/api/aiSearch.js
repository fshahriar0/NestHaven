import api from './axios';

const AMENITY_LABELS = {
  sauna: 'Sauna', balcony: 'Balcony', garden: 'Garden',
  elevator: 'Elevator', storage: 'Storage', petFriendly: 'Pet-friendly',
};
const TYPE_LABELS = { sale: 'For sale', rent: 'For rent', new: 'New build' };
const SORT_LABELS = { price_asc: 'Cheapest first', price_desc: 'Most expensive first' };

const euro = (n) => `€${Number(n).toLocaleString('fi-FI')}`;

// Asks the backend once per page load whether AI search is switched on
// (i.e. an Anthropic API key is configured). Any error counts as "off",
// so AI features stay hidden rather than showing up broken.
let availabilityPromise = null;
export function fetchAIAvailability() {
  if (!availabilityPromise) {
    availabilityPromise = api.get('/listings/ai-search/status')
      .then(({ data }) => data?.available === true)
      .catch(() => false);
  }
  return availabilityPromise;
}

// For tests: forget the cached answer
export function resetAIAvailabilityCache() {
  availabilityPromise = null;
}

// Sends the free-text query to the backend, which asks Claude to turn it into filters.
export async function aiSearch(query) {
  const { data } = await api.post('/listings/ai-search', { query });
  return data;
}

// Converts the filters returned by the AI search into the page's filter state.
export function toFilterState(aiFilters = {}, emptyFilters) {
  return {
    ...emptyFilters,
    type:         aiFilters.type         || '',
    propertyType: aiFilters.propertyType || '',
    city:         aiFilters.city         || '',
    minPrice:     aiFilters.minPrice ? String(aiFilters.minPrice) : '',
    maxPrice:     aiFilters.maxPrice ? String(aiFilters.maxPrice) : '',
    bedrooms:     aiFilters.bedrooms ? String(aiFilters.bedrooms) : '',
    amenities:    Array.isArray(aiFilters.amenities) ? aiFilters.amenities : [],
    sort:         aiFilters.sort || emptyFilters.sort,
  };
}

const URL_KEYS = ['type', 'propertyType', 'city', 'minPrice', 'maxPrice', 'bedrooms'];

// Filters → URL query string, e.g. for a "View listings" link
export function toSearchParams(f = {}) {
  const params = new URLSearchParams();
  URL_KEYS.forEach((k) => { if (f[k]) params.set(k, String(f[k])); });
  if (f.amenities?.length) params.set('amenities', f.amenities.join(','));
  if (f.sort && f.sort !== 'newest') params.set('sort', f.sort);
  return params;
}

// URL query string → page filter state (inverse of toSearchParams)
export function filtersFromParams(params, emptyFilters) {
  const amenities = params.get('amenities');
  return {
    ...emptyFilters,
    type:         params.get('type')         || '',
    propertyType: params.get('propertyType') || params.get('category') || '',
    city:         params.get('city')         || '',
    minPrice:     params.get('minPrice')     || '',
    maxPrice:     params.get('maxPrice')     || '',
    bedrooms:     params.get('bedrooms')     || '',
    amenities:    amenities ? amenities.split(',').filter(Boolean) : [],
    sort:         params.get('sort')         || emptyFilters.sort,
  };
}

// Builds the assistant's chat reply from a real AI search response.
// Only states what the search actually returned — no invented numbers.
export function buildAssistantReply(result = {}) {
  const filters = result.filters || {};
  const chips   = describeFilters(filters);
  const count   = Number(result.totalElements) || 0;

  if (!chips.length) {
    return {
      text: "I couldn't pick out specific search criteria from that. I can search listings by type (buy or rent), " +
            'city, budget, bedrooms and amenities like sauna, balcony or garden. ' +
            'Try something like "2-bedroom flat in Tampere under €250k".',
      action: { label: 'Browse all listings', to: '/properties' },
    };
  }

  const summary = chips.join(' · ');
  const to      = `/properties?${toSearchParams(filters)}`;
  if (count === 0) {
    return {
      text:   `I searched for: ${summary}. No current listings match. Try a higher budget, fewer amenities or a nearby city.`,
      action: { label: 'Adjust filters', to },
    };
  }
  return {
    text:   `I searched for: ${summary}. ${count} listing${count === 1 ? '' : 's'} match${count === 1 ? 'es' : ''}.`,
    action: { label: count === 1 ? 'View listing' : 'View listings', to },
  };
}

// Human-readable chips, e.g. ["For rent", "Vaasa", "Up to €900", "2+ bedrooms", "Balcony"]
export function describeFilters(f = {}) {
  const chips = [];
  if (f.type)         chips.push(TYPE_LABELS[f.type] || f.type);
  if (f.propertyType) chips.push(f.propertyType.charAt(0).toUpperCase() + f.propertyType.slice(1));
  if (f.city)         chips.push(f.city);
  if (f.minPrice && f.maxPrice) chips.push(`${euro(f.minPrice)} – ${euro(f.maxPrice)}`);
  else if (f.maxPrice)          chips.push(`Up to ${euro(f.maxPrice)}`);
  else if (f.minPrice)          chips.push(`From ${euro(f.minPrice)}`);
  if (f.bedrooms)     chips.push(`${f.bedrooms}+ bedroom${Number(f.bedrooms) > 1 ? 's' : ''}`);
  (f.amenities || []).forEach((a) => chips.push(AMENITY_LABELS[a] || a));
  if (SORT_LABELS[f.sort]) chips.push(SORT_LABELS[f.sort]);
  return chips;
}
