// Converts a MongoDB listing document (nested) into the flat shape
// expected by all frontend components (PropertyCard, PropertyDetail, etc.)
export function normalizeProperty(p) {
  if (!p) return null;
  return {
    ...p,
    id: p._id?.toString?.() ?? p.id,
    // flat location
    city:        p.location?.city        ?? p.city        ?? '',
    address:     p.location?.address     ?? p.address     ?? '',
    postalCode:  p.location?.postalCode  ?? p.postalCode  ?? '',
    country:     p.location?.country     ?? p.country     ?? 'Finland',
    // flat features
    bedrooms:     p.features?.bedrooms      ?? p.bedrooms     ?? 0,
    bathrooms:    p.features?.bathrooms     ?? p.bathrooms    ?? 0,
    area:         p.features?.area          ?? p.area         ?? 0,
    floor:        p.features?.floor         ?? p.floor        ?? 0,
    parkingSpaces: p.features?.parkingSpaces ?? p.parkingSpaces ?? 0,
    // flat amenities
    hasSauna:      p.amenities?.sauna       ?? p.hasSauna      ?? false,
    hasBalcony:    p.amenities?.balcony     ?? p.hasBalcony    ?? false,
    hasGarden:     p.amenities?.garden      ?? p.hasGarden     ?? false,
    hasElevator:   p.amenities?.elevator    ?? p.hasElevator   ?? false,
    hasStorage:    p.amenities?.storage     ?? p.hasStorage    ?? false,
    isPetFriendly: p.amenities?.petFriendly ?? p.isPetFriendly ?? false,
    // agent alias (backend returns "owner")
    agent:        p.owner ?? p.agent ?? null,
    // convenience
    primaryImage: p.images?.[0] ?? p.primaryImage ?? null,
  };
}

// Converts a MongoDB user document to the shape AgentList/AgentProfile expect
export function normalizeAgent(a) {
  if (!a) return null;
  return { ...a, id: a._id?.toString?.() ?? a.id };
}
