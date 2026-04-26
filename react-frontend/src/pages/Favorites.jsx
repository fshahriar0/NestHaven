import { useState, useEffect } from 'react';
import api from '../api/axios';
import { normalizeProperty } from '../api/normalize';
import PropertyCard from '../components/PropertyCard';
import LoadingSpinner from '../components/LoadingSpinner';
import Footer from '../components/Footer';

export default function Favorites() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading]       = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/favorites')
      .then(r => setProperties(r.data.map(normalizeProperty)))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  return (
    <div className="min-h-screen bg-ink text-cream">
      <div className="pt-28 pb-10 px-8 md:px-14 border-b border-[rgba(201,169,110,0.12)]">
        <p className="section-label">My Collection</p>
        <h1 className="section-title">Saved Properties</h1>
      </div>
      <div className="max-w-screen-2xl mx-auto px-8 md:px-14 py-12">
        {loading
          ? <LoadingSpinner fullPage={false} />
          : properties.length === 0
            ? <div className="text-center py-28">
                <p className="font-serif text-3xl font-light text-warm/25 mb-2">No saved properties</p>
                <p className="text-warm/30 text-sm">Tap the heart icon on any listing to save it here.</p>
              </div>
            : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-0.5">
                {properties.map(p => <PropertyCard key={p.id} property={p} onFavoriteToggle={load} />)}
              </div>
        }
      </div>
      <Footer />
    </div>
  );
}
