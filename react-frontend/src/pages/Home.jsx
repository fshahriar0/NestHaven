import { useState, useEffect, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import CountUp from 'react-countup';
import api from '../api/axios';
import { normalizeProperty, normalizeAgent } from '../api/normalize';
import PropertyCard from '../components/PropertyCard';
import PropertyCardSkeleton from '../components/PropertyCardSkeleton';
import Footer from '../components/Footer';

const Hero3DBackground = lazy(() => import('../components/Hero3DBackground'));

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

const STATS = [
  { end: 12400, suffix: '+', label: 'Active Listings' },
  { end: 340,   suffix: '+', label: 'Expert Agents'   },
  { end: 98,    suffix: '%', label: 'Client Satisfaction' },
];

// Reusable section animator
function FadeUp({ children, delay = 0, className = '' }) {
  const [ref, inView] = useInView({ threshold: 0.12, triggerOnce: true });
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 36 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: [0.25, 0.4, 0.25, 1] }}
    >
      {children}
    </motion.div>
  );
}

// "Perfect" word with shimmer
function ShimmerWord() {
  return (
    <span className="relative inline-block">
      <em className="italic text-gold">Perfect</em>
      <motion.span
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(105deg, transparent 30%, rgba(232,201,122,0.55) 50%, transparent 70%)',
          backgroundSize: '250% 100%',
        }}
        animate={{ backgroundPosition: ['250% 0%', '-250% 0%'] }}
        transition={{ duration: 2.2, delay: 2, repeat: Infinity, repeatDelay: 4 }}
      />
    </span>
  );
}

export default function Home() {
  const navigate     = useNavigate();
  const reduced      = useReducedMotion();
  const [tab, setTab]           = useState('sale');
  const [city, setCity]         = useState('');
  const [pType, setPType]       = useState('');
  const [featured, setFeatured] = useState([]);
  const [agents, setAgents]     = useState([]);
  const [loadingF, setLoadingF] = useState(true);
  const [cityFocused, setCityFocused] = useState(false);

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

  // Hero text letter animation
  const heroWords = ['Find Your'];
  const letterVariant = {
    hidden:  { opacity: 0, y: 32, filter: 'blur(4px)' },
    visible: (i) => ({
      opacity: 1, y: 0, filter: 'blur(0px)',
      transition: { duration: 0.45, delay: i * 0.04, ease: [0.25, 0.4, 0.25, 1] },
    }),
  };

  return (
    <div className="bg-ink text-cream">

      {/* ── HERO ────────────────────────────────────────────── */}
      <section className="min-h-screen grid md:grid-cols-2 relative overflow-hidden">

        {/* 3D Background — lazy loaded, does not block render */}
        <Suspense fallback={null}>
          <Hero3DBackground />
        </Suspense>

        {/* Left */}
        <div className="flex flex-col justify-center px-8 md:px-14 pt-36 pb-16 relative z-10">
          <motion.p
            className="section-label"
            initial={reduced ? {} : { opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Finland's Premier Property Platform
          </motion.p>

          <h1 className="font-serif text-[clamp(3rem,6vw,5.5rem)] font-light leading-[1.05] text-cream mb-6">
            {/* Line 1 — letter by letter */}
            <span className="block overflow-hidden">
              {!reduced && 'Find Your'.split('').map((ch, i) => (
                <motion.span
                  key={i}
                  custom={i}
                  variants={letterVariant}
                  initial="hidden"
                  animate="visible"
                  className="inline-block"
                  style={{ whiteSpace: ch === ' ' ? 'pre' : 'normal' }}
                >
                  {ch === ' ' ? ' ' : ch}
                </motion.span>
              ))}
              {reduced && 'Find Your'}
            </span>

            {/* Line 2 — shimmer gold */}
            <span className="block overflow-hidden">
              <motion.span
                className="inline-block"
                initial={reduced ? {} : { opacity: 0, filter: 'blur(10px)', y: 20 }}
                animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                transition={{ duration: 0.7, delay: 0.38 }}
              >
                <ShimmerWord />
              </motion.span>
            </span>

            {/* Line 3 — blur to sharp */}
            <span className="block overflow-hidden">
              <motion.span
                className="inline-block"
                initial={reduced ? {} : { opacity: 0, filter: 'blur(14px)' }}
                animate={{ opacity: 1, filter: 'blur(0px)' }}
                transition={{ duration: 0.8, delay: 0.6 }}
              >
                Home
              </motion.span>
            </span>
          </h1>

          <motion.p
            className="text-warm/65 text-base leading-relaxed max-w-sm mb-12"
            initial={reduced ? {} : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            Discover extraordinary properties across Finland — from contemporary city apartments
            to serene lakeside villas. Your next chapter begins here.
          </motion.p>

          {/* Stats with CountUp */}
          <motion.div
            className="flex gap-10"
            initial={reduced ? {} : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.65 }}
          >
            {STATS.map(({ end, suffix, label }) => (
              <div key={label}>
                <div className="font-serif text-[2.2rem] font-semibold text-gold leading-none">
                  <CountUp
                    end={end}
                    duration={2.2}
                    separator=","
                    suffix={suffix}
                    enableScrollSpy
                    scrollSpyOnce
                    start={0}
                  />
                </div>
                <div className="text-[0.68rem] tracking-widest uppercase text-warm/45 mt-1">{label}</div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right — image grid */}
        <div className="hidden md:grid grid-cols-2 grid-rows-2 gap-0.5 relative z-10">
          {HERO_IMGS.map((src, i) => (
            <motion.div
              key={i}
              className="overflow-hidden"
              initial={reduced ? {} : { opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, delay: 0.15 + i * 0.12, ease: [0.25, 0.4, 0.25, 1] }}
            >
              <img
                src={src}
                alt=""
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                loading="lazy"
              />
            </motion.div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-transparent to-transparent pointer-events-none" />
        </div>

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
        >
          <motion.div
            className="w-px h-10 bg-gradient-to-b from-transparent to-gold/60"
            animate={{ scaleY: [0, 1, 0], originY: 0 }}
            transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
          />
          <span className="text-[0.55rem] tracking-[0.3em] uppercase text-gold/40">Scroll</span>
        </motion.div>
      </section>

      {/* ── SEARCH BAR ──────────────────────────────────────── */}
      <motion.section
        className="px-8 md:px-14 -mt-8 relative z-20"
        initial={reduced ? {} : { opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.8, ease: [0.25, 0.4, 0.25, 1] }}
      >
        <div className="relative">
          {/* Tabs */}
          <div className="absolute -top-12 left-0 flex">
            {[['sale','Buy'],['rent','Rent'],['new','New Builds']].map(([val, label]) => (
              <motion.button
                key={val}
                onClick={() => setTab(val)}
                className={`px-7 py-3 text-[0.75rem] tracking-[0.1em] uppercase font-medium transition-all ${
                  tab === val ? 'bg-off-white text-ink' : 'bg-[rgba(255,255,255,0.08)] text-warm hover:bg-[rgba(255,255,255,0.15)]'
                }`}
                whileTap={{ scale: 0.97 }}
              >
                {label}
              </motion.button>
            ))}
          </div>

          {/* Bar — glassmorphism + floating animation */}
          <motion.div
            className="relative"
            animate={{ y: [0, -3, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
          >
            <div
              className="bg-off-white flex flex-wrap md:flex-nowrap items-center gap-0 shadow-2xl"
              style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(201,169,110,0.15)' }}
            >
              <div className="flex items-center flex-1 px-6 min-w-0">
                <svg className="w-4 h-4 text-warm/60 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
                </svg>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && doSearch()}
                  onFocus={() => setCityFocused(true)}
                  onBlur={() => setCityFocused(false)}
                  placeholder="City, neighbourhood, postal code…"
                  className="flex-1 ml-3 bg-transparent text-ink text-sm outline-none py-5 placeholder-[rgba(15,15,13,0.35)] transition-all"
                  style={{ boxShadow: cityFocused ? 'inset 0 -2px 0 #c9a96e' : undefined }}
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
              <motion.button
                onClick={doSearch}
                className="bg-ink text-cream text-[0.78rem] font-semibold tracking-[0.1em] uppercase px-10 py-5 hover:bg-gold hover:text-ink transition-all duration-300 whitespace-nowrap"
                whileTap={{ scale: 0.97 }}
              >
                Search Properties →
              </motion.button>
            </div>
          </motion.div>
        </div>
      </motion.section>

      {/* ── FEATURED LISTINGS ───────────────────────────────── */}
      <section className="px-8 md:px-14 py-24">
        <FadeUp>
          <div className="flex items-end justify-between mb-12">
            <div>
              <p className="section-label">Handpicked for You</p>
              <h2 className="section-title">Featured<br />Properties</h2>
            </div>
            <motion.button
              onClick={() => navigate('/properties')}
              className="text-[0.75rem] tracking-[0.12em] uppercase text-gold border-b border-[rgba(201,169,110,0.3)] pb-0.5 hover:border-gold transition-all hidden md:flex items-center gap-2"
              whileHover={{ x: 4 }}
            >
              View All →
            </motion.button>
          </div>
        </FadeUp>

        {loadingF
          ? <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0.5">
              {Array.from({ length: 4 }).map((_, i) => <PropertyCardSkeleton key={i} />)}
            </div>
          : featured.length > 0
            ? <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0.5">
                {featured.map((p, idx) => <PropertyCard key={p.id} property={p} index={idx} />)}
              </div>
            : <p className="text-warm/40 text-center py-16">No listings yet. Check back soon.</p>
        }
      </section>

      {/* ── CATEGORIES ──────────────────────────────────────── */}
      <section className="px-8 md:px-14 pb-24">
        <FadeUp className="mb-12">
          <p className="section-label">Browse By Type</p>
          <h2 className="section-title">Property<br />Categories</h2>
        </FadeUp>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {CATEGORIES.map((cat, i) => (
            <FadeUp key={cat.value} delay={i * 0.07}>
              <motion.button
                onClick={() => navigate(`/properties?propertyType=${cat.value}`)}
                className="group relative overflow-hidden aspect-[3/4] w-full"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.3 }}
              >
                <img
                  src={cat.img}
                  alt={cat.label}
                  className="w-full h-full object-cover transition-transform duration-600 group-hover:scale-110"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[rgba(15,15,13,0.88)] via-[rgba(15,15,13,0.1)] to-transparent" />
                <div className="absolute bottom-0 left-0 p-4">
                  <p className="font-serif text-xl font-light text-cream group-hover:text-gold transition-colors duration-300">
                    {cat.label}
                  </p>
                </div>
                {/* Gold border trace on hover */}
                <motion.div
                  className="absolute inset-0 border border-gold pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                />
              </motion.button>
            </FadeUp>
          ))}
        </div>
      </section>

      {/* ── AGENTS ──────────────────────────────────────────── */}
      {agents.length > 0 && (
        <section className="px-8 md:px-14 pb-24">
          <FadeUp>
            <div className="flex items-end justify-between mb-12">
              <div>
                <p className="section-label">Our Specialists</p>
                <h2 className="section-title">Expert<br />Agents</h2>
              </div>
              <motion.button
                onClick={() => navigate('/agents')}
                className="text-[0.75rem] tracking-[0.12em] uppercase text-gold border-b border-[rgba(201,169,110,0.3)] pb-0.5 hover:border-gold hidden md:block"
                whileHover={{ x: 4 }}
              >
                Meet All →
              </motion.button>
            </div>
          </FadeUp>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-0.5">
            {agents.map((agent, i) => (
              <FadeUp key={agent.id} delay={i * 0.08}>
                <motion.button
                  onClick={() => navigate(`/agents/${agent.id}`)}
                  className="group relative overflow-hidden aspect-[3/4] bg-[#1a1a17] w-full"
                  whileHover={{ scale: 1.01 }}
                >
                  <div
                    className="w-full h-full bg-cover bg-center bg-[#2a2a26] transition-all duration-500 group-hover:scale-105 filter grayscale-[30%] group-hover:grayscale-0"
                    style={{ backgroundImage: agent.avatar ? `url(${agent.avatar})` : 'url(https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&q=80)' }}
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(15,15,13,0.95)] to-transparent p-6 translate-y-12 group-hover:translate-y-0 transition-transform duration-400">
                    <p className="font-serif text-xl font-light text-cream">{agent.name}</p>
                    <p className="text-[0.68rem] tracking-widest uppercase text-gold mt-1">Agent</p>
                  </div>
                </motion.button>
              </FadeUp>
            ))}
          </div>
        </section>
      )}

      {/* ── TESTIMONIAL ─────────────────────────────────────── */}
      <FadeUp>
        <section className="px-8 md:px-14 py-24 text-center relative overflow-hidden">
          <p className="font-serif text-[20rem] leading-[0.8] text-[rgba(201,169,110,0.03)] absolute top-0 left-1/2 -translate-x-1/2 pointer-events-none select-none">"</p>
          <p className="section-label justify-center mb-12">What Our Clients Say</p>
          <blockquote className="font-serif italic text-[clamp(1.3rem,2.5vw,2rem)] font-light text-cream max-w-3xl mx-auto leading-relaxed">
            "NestHaven didn't just help us find a home — they understood exactly what we were
            looking for and made the entire process feel effortless and exciting."
          </blockquote>
          <p className="text-gold text-[0.75rem] tracking-[0.2em] uppercase mt-8">— Mikaela Virtanen, Helsinki</p>
        </section>
      </FadeUp>

      <Footer />
    </div>
  );
}
