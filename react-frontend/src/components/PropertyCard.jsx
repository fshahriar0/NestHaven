import { Link } from 'react-router-dom';
import { useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const PLACEHOLDER = 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=700&q=70';

export default function PropertyCard({ property, onFavoriteToggle }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [fav, setFav] = useState(property.favorited ?? false);
  const [saving, setSaving] = useState(false);

  // Support both backend type values (sale/rent/new) and legacy uppercase
  const badge = {
    sale:  { label: 'For Sale',  cls: 'bg-gold text-ink' },
    rent:  { label: 'For Rent',  cls: 'bg-sage text-off-white' },
    new:   { label: 'New Build', cls: 'bg-rust text-off-white' },
    // legacy uppercase fallbacks
    BUY:   { label: 'For Sale',  cls: 'bg-gold text-ink' },
    RENT:  { label: 'For Rent',  cls: 'bg-sage text-off-white' },
    NEW:   { label: 'New Build', cls: 'bg-rust text-off-white' },
  }[property.type] || { label: property.type || 'Property', cls: 'bg-gold text-ink' };

  // Support both flat (normalized) and nested (raw) field access
  const city      = property.city      || property.location?.city      || '';
  const bedrooms  = property.bedrooms  ?? property.features?.bedrooms  ?? 0;
  const bathrooms = property.bathrooms ?? property.features?.bathrooms ?? 0;
  const area      = property.area      ?? property.features?.area      ?? 0;
  const propId    = property.id        || property._id?.toString();

  const handleFav = async (e) => {
    e.preventDefault();
    if (!user) { showToast('Sign in to save properties.', 'error'); return; }
    setSaving(true);
    try {
      await api.post(`/favorites/${propId}`);
      setFav(!fav);
      showToast(fav ? 'Removed from favourites.' : 'Saved to favourites.');
      onFavoriteToggle?.();
    } catch {
      showToast('Something went wrong.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const imgSrc = property.primaryImage || property.images?.[0] || PLACEHOLDER;

  return (
    <Link
      to={`/properties/${propId}`}
      className="group relative bg-[#1a1a17] overflow-hidden block"
    >
      {/* Image */}
      <div className="relative overflow-hidden h-64">
        <img
          src={imgSrc}
          alt={property.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          onError={(e) => { e.target.src = PLACEHOLDER; }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[rgba(15,15,13,0.9)] via-transparent to-transparent" />
      </div>

      {/* Badge */}
      <span className={`absolute top-4 left-4 text-[0.62rem] font-bold tracking-[0.15em] uppercase px-3 py-1 ${badge.cls}`}>
        {badge.label}
      </span>

      {/* Favourite */}
      <button
        onClick={handleFav}
        disabled={saving}
        className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm border border-[rgba(201,169,110,0.3)] transition-all duration-300 ${
          fav ? 'bg-rust border-rust' : 'bg-[rgba(15,15,13,0.5)] hover:bg-rust hover:border-rust'
        }`}
      >
        <svg className="w-3.5 h-3.5" fill={fav ? 'white' : 'none'} viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      </button>

      {/* Info */}
      <div className="p-5">
        <p className="font-serif text-xl text-gold font-semibold leading-none mb-2">
          €{Number(property.price).toLocaleString('fi-FI')}
          {property.type === 'rent' && <span className="text-sm font-light text-warm"> /mo</span>}
        </p>
        <p className="text-cream text-sm font-normal leading-snug mb-3">{property.title}</p>
        <p className="text-warm/50 text-xs mb-4">{city}</p>

        <div className="flex items-center gap-4 text-warm/60 text-xs border-t border-[rgba(201,169,110,0.12)] pt-3">
          <span>{bedrooms} bed</span>
          <span>{bathrooms} bath</span>
          <span>{area} m²</span>
        </div>
      </div>
    </Link>
  );
}
