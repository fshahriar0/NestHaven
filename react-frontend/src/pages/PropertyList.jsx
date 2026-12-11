import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { normalizeProperty } from '../api/normalize';
import PropertyCard from '../components/PropertyCard';
import PropertyCardSkeleton from '../components/PropertyCardSkeleton';
import FilterSidebar from '../components/FilterSidebar';
import Pagination from '../components/Pagination';
import Footer from '../components/Footer';
import AISearchBar from '../components/AISearchBar';
import { toFilterState, filtersFromParams } from '../api/aiSearch';

const EMPTY_FILTERS = {
  type: '', propertyType: '', city: '',
  minPrice: '', maxPrice: '', bedrooms: '', amenities: [], sort: 'newest',
};

export default function PropertyList() {
  const [searchParams] = useSearchParams();

  const [filters, setFilters] = useState(() => filtersFromParams(searchParams, EMPTY_FILTERS));

  // Re-apply filters when the URL changes while this page is open
  // (e.g. a "View listings" link from the AI assistant).
  const paramsKey = searchParams.toString();
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    setFilters(filtersFromParams(new URLSearchParams(paramsKey), EMPTY_FILTERS));
    setPage(0);
  }, [paramsKey]);

  const [data, setData]           = useState({ content: [], totalPages: 0, totalElements: 0, page: 0 });
  const [page, setPage]           = useState(0);
  const [loading, setLoading]     = useState(true);
  const [sidebarOpen, setSidebar] = useState(false);

  const fetchProperties = useCallback(async (f, p) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (f.type)         params.set('type',         f.type);
      if (f.propertyType) params.set('propertyType', f.propertyType);
      if (f.city)         params.set('city',         f.city);
      if (f.minPrice)     params.set('minPrice',     f.minPrice);
      if (f.maxPrice)     params.set('maxPrice',     f.maxPrice);
      if (f.bedrooms)     params.set('bedrooms',     f.bedrooms);
      if (f.amenities?.length) params.set('amenities', f.amenities.join(','));
      params.set('sort',  f.sort);
      params.set('page',  p);
      params.set('limit', 12);
      const { data: d } = await api.get(`/listings?${params}`);
      setData({
        content:       (d.content || []).map(normalizeProperty),
        totalPages:    d.totalPages,
        totalElements: d.totalElements,
        page:          d.page,
      });
    } catch {
      setData({ content: [], totalPages: 0, totalElements: 0, page: 0 });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProperties(filters, page); }, [filters, page, fetchProperties]);

  const handleFilterChange = (f) => { setFilters(f); setPage(0); };
  const handleReset = () => { setFilters(EMPTY_FILTERS); setPage(0); };
  const handleAIFilters = (aiFilters) => { setFilters(toFilterState(aiFilters, EMPTY_FILTERS)); setPage(0); };

  const pageTitle = () => {
    if (filters.type === 'sale') return 'Properties for Sale';
    if (filters.type === 'rent') return 'Properties for Rent';
    if (filters.type === 'new')  return 'New Builds';
    return 'All Properties';
  };

  return (
    <div className="min-h-screen bg-ink text-cream">
      {/* Header */}
      <div className="pt-28 pb-10 px-8 md:px-14 border-b border-[rgba(201,169,110,0.12)]">
        <p className="section-label">{filters.city || 'Finland'}</p>
        <div className="flex items-end justify-between gap-4">
          <h1 className="section-title">{pageTitle()}</h1>
          <p className="text-warm/40 text-sm shrink-0">
            {loading ? '—' : `${data.totalElements} results`}
          </p>
        </div>
      </div>

      <div className="max-w-screen-2xl mx-auto px-8 md:px-14 py-10">
        <AISearchBar onApply={handleAIFilters} onClear={handleReset} />

        {/* Mobile filter toggle */}
        <button
          onClick={() => setSidebar(!sidebarOpen)}
          className="md:hidden mb-6 btn-outline text-[0.72rem] flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18M7 12h10M11 20h2" />
          </svg>
          {sidebarOpen ? 'Hide Filters' : 'Show Filters'}
        </button>

        <div className="flex gap-8">
          {/* Sidebar */}
          <div className={`${sidebarOpen ? 'block' : 'hidden'} md:block w-full md:w-72 shrink-0`}>
            <FilterSidebar filters={filters} onChange={handleFilterChange} onReset={handleReset} />
          </div>

          {/* Grid */}
          <div className="flex-1 min-w-0">
            {loading
              ? <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-0.5">
                  {Array.from({ length: 6 }).map((_, i) => <PropertyCardSkeleton key={i} />)}
                </div>
              : data.content.length > 0
                ? <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-0.5">
                      {data.content.map(p => (
                        <PropertyCard key={p.id} property={p} onFavoriteToggle={() => fetchProperties(filters, page)} />
                      ))}
                    </div>
                    <Pagination
                      page={data.page}
                      totalPages={data.totalPages}
                      onPageChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    />
                  </>
                : <div className="flex flex-col items-center justify-center py-32 text-center">
                    <p className="font-serif text-3xl font-light text-warm/30 mb-3">No results</p>
                    <p className="text-warm/30 text-sm">Try adjusting your filters</p>
                    <button onClick={handleReset} className="mt-6 btn-outline text-xs">Clear Filters</button>
                  </div>
            }
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
