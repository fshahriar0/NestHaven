export default function FilterSidebar({ filters, onChange, onReset }) {
  const handle = (key, val) => onChange({ ...filters, [key]: val });

  return (
    <aside className="bg-[#141412] border border-[rgba(201,169,110,0.12)] p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-serif text-lg font-light text-cream">Filters</h3>
        <button onClick={onReset} className="text-[0.7rem] tracking-widest uppercase text-gold/60 hover:text-gold transition-colors">
          Reset
        </button>
      </div>

      {/* Type */}
      <div>
        <p className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Listing Type</p>
        <div className="flex gap-2 mt-2">
          {[['', 'All'], ['sale', 'Buy'], ['rent', 'Rent'], ['new', 'New']].map(([val, label]) => (
            <button
              key={val}
              onClick={() => handle('type', val)}
              className={`flex-1 py-2 text-[0.68rem] tracking-wider uppercase transition-all border ${
                filters.type === val
                  ? 'bg-gold text-ink border-gold'
                  : 'border-[rgba(201,169,110,0.2)] text-warm/60 hover:border-gold/40'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Category */}
      <div>
        <p className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Category</p>
        <select
          value={filters.propertyType}
          onChange={(e) => handle('propertyType', e.target.value)}
          className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-warm text-sm px-3 py-2 outline-none mt-2"
        >
          <option value="">Any Category</option>
          <option value="apartment">Apartment</option>
          <option value="house">House</option>
          <option value="villa">Villa</option>
          <option value="townhouse">Townhouse</option>
          <option value="cottage">Cottage</option>
          <option value="studio">Studio</option>
          <option value="commercial">Commercial</option>
        </select>
      </div>

      {/* City */}
      <div>
        <p className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>City</p>
        <input
          type="text"
          value={filters.city}
          onChange={(e) => handle('city', e.target.value)}
          placeholder="Helsinki, Espoo…"
          className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2 outline-none mt-2 placeholder-warm/30 focus:border-gold transition-colors"
        />
      </div>

      {/* Price Range */}
      <div>
        <p className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Price Range (€)</p>
        <div className="flex gap-2 mt-2">
          <input
            type="number"
            value={filters.minPrice}
            onChange={(e) => handle('minPrice', e.target.value)}
            placeholder="Min"
            className="w-1/2 bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2 outline-none focus:border-gold transition-colors"
          />
          <input
            type="number"
            value={filters.maxPrice}
            onChange={(e) => handle('maxPrice', e.target.value)}
            placeholder="Max"
            className="w-1/2 bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2 outline-none focus:border-gold transition-colors"
          />
        </div>
      </div>

      {/* Bedrooms */}
      <div>
        <p className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Min. Bedrooms</p>
        <div className="flex gap-2 mt-2">
          {['', '1', '2', '3', '4'].map((b) => (
            <button
              key={b}
              onClick={() => handle('bedrooms', b)}
              className={`flex-1 py-2 text-[0.7rem] transition-all border ${
                filters.bedrooms === b
                  ? 'bg-gold text-ink border-gold'
                  : 'border-[rgba(201,169,110,0.2)] text-warm/60 hover:border-gold/40'
              }`}
            >
              {b || 'Any'}
            </button>
          ))}
        </div>
      </div>

      {/* Sort */}
      <div>
        <p className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Sort By</p>
        <select
          value={filters.sort}
          onChange={(e) => handle('sort', e.target.value)}
          className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-warm text-sm px-3 py-2 outline-none mt-2"
        >
          <option value="newest">Newest First</option>
          <option value="price_asc">Price: Low → High</option>
          <option value="price_desc">Price: High → Low</option>
        </select>
      </div>
    </aside>
  );
}
