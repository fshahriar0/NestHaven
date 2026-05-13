import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { normalizeProperty } from '../api/normalize';
import ImageGallery from '../components/ImageGallery';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmModal from '../components/ConfirmModal';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const TYPE_BADGE = {
  rent: { label: 'For Rent',  cls: 'bg-sage text-off-white' },
  new:  { label: 'New Build', cls: 'bg-rust text-off-white' },
  sale: { label: 'For Sale',  cls: 'bg-gold text-ink' },
};

export default function PropertyDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(null);
  const [fav, setFav]           = useState(false);
  const [inquiry, setInquiry]   = useState({ name: user?.name || '', email: user?.email || '', phone: '', message: '' });
  const [sending, setSending]   = useState(false);
  const [sent, setSent]         = useState(false);

  useEffect(() => {
    api.get(`/listings/${id}`)
      .then(r => {
        const p = normalizeProperty(r.data);
        setProperty(p);
        setFav(r.data.favorited ?? false);
      })
      .catch(() => navigate('/properties', { replace: true }))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const toggleFav = async () => {
    if (!user) { showToast('Sign in to save properties.', 'error'); return; }
    await api.post(`/favorites/${id}`);
    setFav(!fav);
    showToast(fav ? 'Removed from favourites.' : 'Saved to favourites.');
  };

  const handleDelete = () => setModal({
    message: 'Delete this property? This cannot be undone.',
    action: async () => {
      await api.delete(`/listings/${id}`);
      showToast('Property deleted.');
      navigate('/dashboard');
    },
  });

  const sendInquiry = async (e) => {
    e.preventDefault();
    if (!user) { showToast('Sign in to send an enquiry.', 'error'); navigate('/login'); return; }
    setSending(true);
    try {
      await api.post('/enquiries', { listingId: id, ...inquiry });
      setSent(true);
      showToast('Enquiry sent successfully!');
    } catch (err) {
      const status = err.response?.status;
      const msg    = err.response?.data?.message || 'Failed to send enquiry.';
      // 409 = duplicate — the enquiry exists; treat as "already sent" so the
      // form transitions to confirmation state instead of staying open.
      if (status === 409) {
        setSent(true);
        showToast('You have already contacted this agent about this property.');
      } else {
        showToast(msg, 'error');
      }
    } finally {
      setSending(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!property) return null;

  const p = property;

  const badge    = TYPE_BADGE[p.type] || TYPE_BADGE.sale;
  const agent    = p.agent || p.owner;
  const agentId  = agent?._id?.toString() || agent?.id;
  const canManage = user && (
    user._id === agentId || user.id === agentId || user.role === 'admin'
  );

  const amenities = [
    { key: 'hasSauna',      label: 'Sauna' },
    { key: 'hasBalcony',    label: 'Balcony' },
    { key: 'hasGarden',     label: 'Garden' },
    { key: 'hasElevator',   label: 'Elevator' },
    { key: 'hasStorage',    label: 'Storage' },
    { key: 'isPetFriendly', label: 'Pet Friendly' },
  ].filter(a => p[a.key]);

  return (
    <div className="min-h-screen bg-ink text-cream">
      {modal && (
        <ConfirmModal
          message={modal.message}
          onConfirm={async () => { await modal.action(); setModal(null); }}
          onCancel={() => setModal(null)}
        />
      )}
      <div className="max-w-screen-xl mx-auto px-6 md:px-14 pt-28 pb-16">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-warm/40 text-xs tracking-wide mb-8">
          <Link to="/" className="hover:text-gold">Home</Link>
          <span>›</span>
          <Link to="/properties" className="hover:text-gold">Properties</Link>
          <span>›</span>
          <span className="text-warm/70">{p.title}</span>
        </div>

        <div className="grid md:grid-cols-3 gap-10">
          {/* Main content */}
          <div className="md:col-span-2">
            <ImageGallery images={p.images} />

            <div className="mt-8">
              {/* Title + badge */}
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <span className={`text-[0.62rem] font-bold tracking-[0.15em] uppercase px-3 py-1 inline-block mb-3 ${badge.cls}`}>
                    {badge.label}
                  </span>
                  <h1 className="font-serif text-3xl md:text-4xl font-light leading-tight">{p.title}</h1>
                  <p className="text-warm/50 mt-1">{p.address}{p.address && p.city ? ', ' : ''}{p.city}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-serif text-3xl font-semibold text-gold">
                    €{Number(p.price).toLocaleString('fi-FI')}
                    {p.type === 'rent' && <span className="text-lg font-light text-warm">/mo</span>}
                  </p>
                  <p className="text-warm/40 text-xs mt-1">{p.views} views</p>
                </div>
              </div>

              {/* Key stats */}
              <div className="grid grid-cols-4 gap-0.5 mb-8">
                {[
                  ['Bedrooms',  p.bedrooms],
                  ['Bathrooms', p.bathrooms],
                  ['Area',      `${p.area} m²`],
                  ['Floor',     p.floor || '—'],
                ].map(([l, v]) => (
                  <div key={l} className="bg-[#1a1a17] px-5 py-4 text-center">
                    <p className="text-gold font-serif text-xl font-semibold">{v}</p>
                    <p className="text-warm/45 text-xs tracking-wide mt-1">{l}</p>
                  </div>
                ))}
              </div>

              {/* Description */}
              <div className="mb-8">
                <h2 className="font-serif text-xl font-light text-cream mb-3">Description</h2>
                <p className="text-warm/65 leading-relaxed text-sm whitespace-pre-line">{p.description}</p>
              </div>

              {/* Amenities */}
              {amenities.length > 0 && (
                <div className="mb-8">
                  <h2 className="font-serif text-xl font-light mb-4">Amenities</h2>
                  <div className="flex flex-wrap gap-2">
                    {amenities.map(a => (
                      <span key={a.key} className="border border-[rgba(201,169,110,0.25)] text-warm/70 text-xs tracking-wide px-4 py-2">
                        {a.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Manage buttons */}
              {canManage && (
                <div className="flex gap-3 mb-8">
                  <button onClick={() => navigate(`/dashboard/edit/${id}`)} className="btn-outline text-xs px-5 py-2.5">
                    Edit Property
                  </button>
                  <button onClick={handleDelete} className="text-rust border border-rust/40 text-xs tracking-widest uppercase px-5 py-2.5 hover:bg-rust hover:text-white transition-all">
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Agent card */}
            {agent && (
              <div className="bg-[#141412] border border-[rgba(201,169,110,0.12)] p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-full overflow-hidden bg-[#2a2a26] shrink-0">
                    {agent.avatar
                      ? <img src={agent.avatar} alt={agent.name} className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center text-gold font-serif text-xl">
                          {agent.name?.[0] || 'A'}
                        </div>
                    }
                  </div>
                  <div>
                    <p className="text-cream font-medium">{agent.name}</p>
                    <p className="text-gold text-xs tracking-wide">Property Agent</p>
                  </div>
                </div>
                {agent.phone && (
                  <a href={`tel:${agent.phone}`} className="block text-sm text-warm/60 hover:text-gold mb-1">{agent.phone}</a>
                )}
                {agentId && (
                  <Link to={`/agents/${agentId}`} className="mt-4 block text-center border border-[rgba(201,169,110,0.25)] text-gold text-[0.72rem] tracking-widest uppercase py-2 hover:bg-gold hover:text-ink transition-all">
                    View Profile
                  </Link>
                )}
              </div>
            )}

            {/* Save */}
            <button
              onClick={toggleFav}
              className={`w-full flex items-center justify-center gap-2 py-3 text-[0.72rem] tracking-widest uppercase border transition-all ${
                fav ? 'bg-rust border-rust text-white' : 'border-[rgba(201,169,110,0.25)] text-warm hover:border-rust hover:text-rust'
              }`}
            >
              <svg className="w-4 h-4" fill={fav ? 'white' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              {fav ? 'Saved' : 'Save Property'}
            </button>

            {/* Enquiry form — hidden from the listing owner */}
            {!canManage && (
            <div className="bg-[#141412] border border-[rgba(201,169,110,0.12)] p-6">
              <h3 className="font-serif text-lg font-light mb-5">Send Enquiry</h3>
              {sent
                ? <div className="bg-[rgba(122,140,110,0.1)] border-l-2 border-sage px-4 py-3 text-sage text-sm">
                    Your enquiry has been sent. The agent will contact you soon.
                  </div>
                : <form onSubmit={sendInquiry} className="space-y-3">
                    <div>
                      <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Name</label>
                      <input type="text" value={inquiry.name}
                        onChange={e => setInquiry({...inquiry, name: e.target.value})}
                        className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none focus:border-gold transition-colors"
                        required />
                    </div>
                    <div>
                      <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Email</label>
                      <input type="email" value={inquiry.email}
                        onChange={e => setInquiry({...inquiry, email: e.target.value})}
                        className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none focus:border-gold transition-colors"
                        required />
                    </div>
                    <div>
                      <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Phone (optional)</label>
                      <input type="tel" value={inquiry.phone}
                        onChange={e => setInquiry({...inquiry, phone: e.target.value})}
                        className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none focus:border-gold transition-colors" />
                    </div>
                    <div>
                      <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Message</label>
                      <textarea value={inquiry.message}
                        onChange={e => setInquiry({...inquiry, message: e.target.value})}
                        rows={4} minLength={10} required
                        className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none focus:border-gold transition-colors resize-none" />
                    </div>
                    <button type="submit" disabled={sending}
                      className="w-full bg-gold text-ink py-3 text-[0.75rem] font-semibold tracking-widest uppercase hover:bg-gold-light transition-all disabled:opacity-50">
                      {sending ? 'Sending…' : 'Send Message'}
                    </button>
                  </form>
              }
            </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
