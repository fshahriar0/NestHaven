import api from './axios';

const AMENITY_LABELS = {
  sauna: 'Sauna', balcony: 'Balcony', garden: 'Garden',
  elevator: 'Elevator', storage: 'Storage', petFriendly: 'Pet-friendly',
};
const TYPE_LABELS = { sale: 'For sale', rent: 'For rent', new: 'New build' };
const SORT_LABELS = { price_asc: 'Cheapest first', price_desc: 'Most expensive first' };

const euro = (n) => `€${Number(n).toLocaleString('fi-FI')}`;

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
