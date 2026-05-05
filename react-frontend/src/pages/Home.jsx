import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { normalizeProperty, normalizeAgent } from '../api/normalize';
import PropertyCard from '../components/PropertyCard';
import PropertyCardSkeleton from '../components/PropertyCardSkeleton';
import Footer from '../components/Footer';

const HERO_IMGS = [
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=700&q=80',
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=700&q=80',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=700&q=80',
  'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=700&q=80',
];

const CATEGORIES = [
  { label: 'Apartments', value: 'apartment', img: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400&q=80' },
  { label: 'Houses',     value: 'house',     img: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=400&q=80' },
  { label: 'Villas',     value: 'villa',     img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=400&q=80' },
  { label: 'Cottages',   value: 'cottage',   img: 'https://images.unsplash.com/photo-1416331108676-a22ccb276e35?w=400&q=80' },
  { label: 'Commercial', value: 'commercial',img: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&q=80' },
];

export default function Home() {
  const navigate = useNavigate();
  const [tab, setTab]           = useState('sale');
  const [city, setCity]         = useState('');
  const [pType, setPType]       = useState('');
  const [featured, setFeatured] = useState([]);
  const [agents, setAgents]     = useState([]);
  const [loadingF, setLoadingF] = useState(true);

  useEffect(() => {
    api.get('/listings?limit=4')
      .then(r => setFeatured((r.data.content || []).map(normalizeProperty)))
      .catch(() => {})
      .finally(() => setLoadingF(false));

    api.get('/agents')
      .then(r => setAgents(r.data.slice(0, 4).map(normalizeAgent)))
      .catch(() => {});
  }, []);

  const doSearch = () => {
    const p = new URLSearchParams();
    if (tab)   p.set('type', tab);
    if (city)  p.set('city', city);
    if (pType) p.set('propertyType', pType);
    navigate(`/properties?${p}`);
  };

  return (
    <div className="bg-ink text-cream">
      {/* ── HERO ──────────────────────────────────────────── */}
      <section className="min-h-screen grid md:grid-cols-2 relative overflow-hidden">
        {/* Left */}
        <div className="flex flex-col justify-center px-8 md:px-14 pt-36 pb-16 relative z-10">
          <p className="section-label animate-fade-up">Finland's Premier Property Platform</p>
          <h1 className="font-serif text-[clamp(3rem,6vw,5.5rem)] font-light leading-[1.05] text-cream mb-6 animate-fade-up delay-150">
            Find Your<br /><em className="italic text-gold">Perfect</em><br />Home
          </h1>
          <p className="text-warm/65 text-base leading-relaxed max-w-sm mb-12 animate-fade-up delay-300">
            Discover extraordinary properties across Finland — from contemporary city apartments
            to serene lakeside villas. Your next chapter begins here.
          </p>
          <div className="flex gap-10 animate-fade-up delay-450">
            {[['12,400+', 'Active Listings'], ['340+', 'Expert Agents'], ['98%', 'Client Satisfaction']].map(([n, l]) => (
              <div key={l}>
                <div className="font-serif text-[2.2rem] font-semibold text-gold leading-none">{n}</div>
                <div className="text-[0.68rem] tracking-widest uppercase text-warm/45 mt-1">{l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right — image grid */}
        <div className="hidden md:grid grid-cols-2 grid-rows-2 gap-0.5 relative">
          {HERO_IMGS.map((src, i) => (
            <div key={i} className="overflow-hidden">
              <img src={src} alt="" className="w-full h-full object-cover transition-transform duration-700 hover:scale-105" />
            </div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-transparent to-transparent pointer-events-none" />
        </div>
      </section>

      {/* ── SEARCH BAR ────────────────────────────────────── */}
      <section className="px-8 md:px-14 -mt-8 relative z-20">
        <div className="relative">
          {/* Tabs */}
          <div className="absolute -top-12 left-0 flex">
            {[['sale','Buy'],['rent','Rent'],['new','New Builds']].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setTab(val)}
                className={`px-7 py-3 text-[0.75rem] tracking-[0.1em] uppercase font-medium transition-all ${
                  tab === val ? 'bg-off-white text-ink' : 'bg-[rgba(255,255,255,0.1)] text-warm hover:bg-[rgba(255,255,255,0.18)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Bar */}
          <div className="bg-off-white flex flex-wrap md:flex-nowrap items-center gap-0 shadow-2xl">
            <div className="flex items-center flex-1 px-6 min-w-0">
              <svg className="w-4 h-4 text-warm/60 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
              </svg>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && doSearch()}
                placeholder="City, neighbourhood, postal code…"
                className="flex-1 ml-3 bg-transparent text-ink text-sm outline-none py-5 placeholder-[rgba(15,15,13,0.35)]"
              />
            </div>
            <div className="w-px h-9 bg-[rgba(15,15,13,0.1)] hidden md:block" />
            <select
              value={pType}
              onChange={(e) => setPType(e.target.value)}
              className="bg-transparent text-ink text-sm px-5 py-5 outline-none cursor-pointer hidden md:block"
            >
              <option value="">Any type</option>
              <option value="apartment">Apartment</option>
              <option value="house">House</option>
              <option value="villa">Villa</option>
              <option value="studio">Studio</option>
              <option value="commercial">Commercial</option>
            </select>
            <button
              onClick={doSearch}
              className="bg-ink text-cream text-[0.78rem] font-semibold tracking-[0.1em] uppercase px-10 py-5 hover:bg-gold hover:text-ink transition-all duration-300 whitespace-nowrap"
            >
              Search Properties →
            </button>
          </div>
        </div>
      </section>

      {/* ── FEATURED LISTINGS ─────────────────────────────── */}
      <section className="px-8 md:px-14 py-24">
        <div className="flex items-end justify-between mb-12">
          <div>
            <p className="section-label">Handpicked for You</p>
            <h2 className="section-title">Featured<br />Properties</h2>
          </div>
          <button
            onClick={() => navigate('/properties')}
            className="text-[0.75rem] tracking-[0.12em] uppercase text-gold border-b border-[rgba(201,169,110,0.3)] pb-0.5 hover:border-gold transition-all hidden md:flex items-center gap-2"
          >
            View All →
          </button>
        </div>

        {loadingF
          ? <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0.5">
              {Array.from({ length: 4 }).map((_, i) => <PropertyCardSkeleton key={i} />)}
            </div>
          : featured.length > 0
            ? <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0.5">
                {featured.map(p => <PropertyCard key={p.id} property={p} />)}
              </div>
            : <p className="text-warm/40 text-center py-16">No listings yet. Check back soon.</p>
        }
      </section>

      {/* ── CATEGORIES ────────────────────────────────────── */}
      <section className="px-8 md:px-14 pb-24">
        <div className="mb-12">
          <p className="section-label">Browse By Type</p>
          <h2 className="section-title">Property<br />Categories</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => navigate(`/properties?propertyType=${cat.value}`)}
              className="group relative overflow-hidden aspect-[3/4]"
            >
              <img src={cat.img} alt={cat.label} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-[rgba(15,15,13,0.85)] via-[rgba(15,15,13,0.1)] to-transparent" />
              <div className="absolute bottom-0 left-0 p-4">
                <p className="font-serif text-xl font-light text-cream">{cat.label}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ── AGENTS ────────────────────────────────────────── */}
      {agents.length > 0 && (
        <section className="px-8 md:px-14 pb-24">
          <div className="flex items-end justify-between mb-12">
            <div>
              <p className="section-label">Our Specialists</p>
              <h2 className="section-title">Expert<br />Agents</h2>
            </div>
            <button onClick={() => navigate('/agents')}
              className="text-[0.75rem] tracking-[0.12em] uppercase text-gold border-b border-[rgba(201,169,110,0.3)] pb-0.5 hover:border-gold hidden md:block">
              Meet All →
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-0.5">
            {agents.map((agent) => (
              <button
                key={agent.id}
                onClick={() => navigate(`/agents/${agent.id}`)}
                className="group relative overflow-hidden aspect-[3/4] bg-[#1a1a17]"
              >
                <div
                  className="w-full h-full bg-cover bg-center bg-[#2a2a26] transition-all duration-500 group-hover:scale-105 filter grayscale-[30%] group-hover:grayscale-0"
                  style={{ backgroundImage: agent.avatar ? `url(${agent.avatar})` : 'url(https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&q=80)' }}
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(15,15,13,0.95)] to-transparent p-6 translate-y-12 group-hover:translate-y-0 transition-transform duration-400">
                  <p className="font-serif text-xl font-light text-cream">{agent.name}</p>
                  <p className="text-[0.68rem] tracking-widest uppercase text-gold mt-1">Agent</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ── TESTIMONIAL ───────────────────────────────────── */}
      <section className="px-8 md:px-14 py-24 text-center relative overflow-hidden">
        <p className="font-serif text-[20rem] leading-[0.8] text-[rgba(201,169,110,0.03)] absolute top-0 left-1/2 -translate-x-1/2 pointer-events-none select-none">"</p>
        <p className="section-label justify-center mb-12">What Our Clients Say</p>
        <blockquote className="font-serif italic text-[clamp(1.3rem,2.5vw,2rem)] font-light text-cream max-w-3xl mx-auto leading-relaxed">
          "NestHaven didn't just help us find a home — they understood exactly what we were
          looking for and made the entire process feel effortless and exciting."
        </blockquote>
        <p className="text-gold text-[0.75rem] tracking-[0.2em] uppercase mt-8">— Mikaela Virtanen, Helsinki</p>
      </section>

      <Footer />
    </div>
  );
}
