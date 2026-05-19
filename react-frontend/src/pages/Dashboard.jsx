import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { normalizeProperty } from '../api/normalize';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmModal from '../components/ConfirmModal';

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [tab, setTab]             = useState('listings');
  const [listings, setListings]   = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [modal, setModal]         = useState(null); // { message, action }

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      api.get('/listings/my'),
      api.get('/enquiries/received'),
    ]).then(([l, e]) => {
      setListings((l.data.content || []).map(normalizeProperty));
      setEnquiries(e.data.content || []);
    }).catch(() => showToast('Failed to load data.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(loadAll, []);

  const markRead = async (id) => {
    await api.put(`/enquiries/${id}/read`);
    setEnquiries(prev => prev.map(e => e._id === id || e.id === id ? { ...e, status: 'read' } : e));
  };

  const requestDeleteEnquiry = (id) => setModal({
    message: 'Delete this enquiry?',
    action: async () => {
      await api.delete(`/enquiries/${id}`);
      setEnquiries(prev => prev.filter(e => e._id !== id && e.id !== id));
      showToast('Enquiry deleted.');
    },
  });

  const requestDeleteListing = (id) => setModal({
    message: 'Delete this property? This cannot be undone.',
    action: async () => {
      await api.delete(`/listings/${id}`);
      setListings(prev => prev.filter(l => l.id !== id && l._id !== id));
      showToast('Property deleted.');
    },
  });

  const unread = enquiries.filter(e => e.status === 'unread').length;

  if (loading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-ink text-cream">
      {modal && (
        <ConfirmModal
          message={modal.message}
          onConfirm={async () => { await modal.action(); setModal(null); }}
          onCancel={() => setModal(null)}
        />
      )}
      <div className="pt-28 pb-10 px-8 md:px-14 border-b border-[rgba(201,169,110,0.12)]">
        <p className="section-label">{user?.role === 'admin' ? 'Admin Panel' : user?.role === 'agent' ? 'Agent Panel' : 'My Dashboard'}</p>
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <h1 className="section-title">Welcome,<br />{user?.name?.split(' ')[0]}</h1>
          <Link to="/dashboard/add" className="btn-gold">+ Add Property</Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mt-8 max-w-lg">
          {[['Active Listings', listings.filter(l => l.status === 'active' && l.approvalStatus === 'approved').length], ['Unread Enquiries', unread], ['Total Enquiries', enquiries.length]].map(([l, v]) => (
            <div key={l} className="bg-[#141412] border border-[rgba(201,169,110,0.1)] px-5 py-4">
              <p className="font-serif text-2xl font-semibold text-gold">{v}</p>
              <p className="text-warm/45 text-[0.68rem] tracking-wide mt-1">{l}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-screen-xl mx-auto px-8 md:px-14 py-8">
        {/* Tabs */}
        <div className="flex gap-0 border-b border-[rgba(201,169,110,0.12)] mb-8">
          {[['listings', 'My Listings'], ['enquiries', `Enquiries${unread > 0 ? ` (${unread})` : ''}`]].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-6 py-3 text-[0.75rem] tracking-[0.12em] uppercase transition-all border-b-2 ${
                tab === key ? 'text-gold border-gold' : 'text-warm/50 border-transparent hover:text-warm'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Listings tab */}
        {tab === 'listings' && (
          <div className="space-y-2">
            {listings.length === 0
              ? <div className="text-center py-20">
                  <p className="text-warm/30 mb-4">You haven't listed any properties yet.</p>
                  <Link to="/dashboard/add" className="btn-gold">Add Your First Property</Link>
                </div>
              : listings.map(p => {
                  const pId = p.id || p._id?.toString();
                  return (
                    <div key={pId} className="bg-[#141412] border border-[rgba(201,169,110,0.1)] flex items-center gap-4 p-4">
                      <div className="w-20 h-16 shrink-0 overflow-hidden bg-[#2a2a26]">
                        {p.primaryImage || p.images?.[0]
                          ? <img src={p.primaryImage || p.images[0]} alt="" className="w-full h-full object-cover" />
                          : <div className="w-full h-full bg-[#2a2a26]" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-cream text-sm font-medium truncate">{p.title}</p>
                        <p className="text-warm/45 text-xs mt-0.5">{p.city} · {p.type}</p>
                      </div>
                      <p className="font-serif text-lg text-gold shrink-0 hidden sm:block">
                        €{Number(p.price).toLocaleString('fi-FI')}
                      </p>
                      {p.approvalStatus === 'pending' && (
                        <span className="text-[0.62rem] font-bold tracking-widest uppercase px-2 py-1 shrink-0 bg-yellow-900/30 text-yellow-400">Pending Review</span>
                      )}
                      {p.approvalStatus === 'rejected' && (
                        <span className="text-[0.62rem] font-bold tracking-widest uppercase px-2 py-1 shrink-0 bg-rust/20 text-rust">Rejected</span>
                      )}
                      {p.approvalStatus === 'approved' && (
                        <span className={`text-[0.62rem] font-bold tracking-widest uppercase px-2 py-1 shrink-0 ${
                          p.status === 'active' ? 'bg-sage/20 text-sage' : 'bg-warm/10 text-warm/50'
                        }`}>{p.status}</span>
                      )}
                      <div className="flex gap-2 shrink-0">
                        <Link to={`/dashboard/edit/${pId}`}
                          className="text-[0.68rem] tracking-widest uppercase border border-[rgba(201,169,110,0.25)] px-3 py-1.5 text-warm hover:border-gold hover:text-gold transition-all">
                          Edit
                        </Link>
                        <button onClick={() => requestDeleteListing(pId)}
                          className="text-[0.68rem] tracking-widest uppercase border border-rust/30 px-3 py-1.5 text-rust hover:bg-rust hover:text-white transition-all">
                          Del
                        </button>
                      </div>
                    </div>
                  );
                })
            }
          </div>
        )}

        {/* Enquiries tab */}
        {tab === 'enquiries' && (
          <div className="space-y-3">
            {enquiries.length === 0
              ? <p className="text-warm/30 text-center py-20">No enquiries received yet.</p>
              : enquiries.map(enq => {
                  const eId = enq._id?.toString() || enq.id;
                  return (
                    <div key={eId} className={`bg-[#141412] border p-5 ${
                      enq.status === 'unread' ? 'border-gold/30' : 'border-[rgba(201,169,110,0.1)]'
                    }`}>
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div>
                          <p className="text-cream font-medium text-sm">{enq.name}
                            {enq.status === 'unread' && (
                              <span className="ml-2 text-[0.6rem] bg-gold text-ink px-2 py-0.5 uppercase tracking-wider font-bold">New</span>
                            )}
                          </p>
                          <p className="text-warm/45 text-xs">{enq.email}{enq.phone ? ` · ${enq.phone}` : ''}</p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          {enq.status === 'unread' && (
                            <button onClick={() => markRead(eId)}
                              className="text-[0.65rem] tracking-widest uppercase border border-[rgba(201,169,110,0.25)] px-3 py-1 text-warm hover:border-gold hover:text-gold transition-all">
                              Mark Read
                            </button>
                          )}
                          <button onClick={() => requestDeleteEnquiry(eId)}
                            className="text-[0.65rem] tracking-widest uppercase border border-rust/30 px-3 py-1 text-rust hover:bg-rust hover:text-white transition-all">
                            Delete
                          </button>
                        </div>
                      </div>
                      <p className="text-warm/60 text-sm leading-relaxed">{enq.message}</p>
                      {enq.listing && (
                        <p className="text-warm/30 text-xs mt-3">
                          {typeof enq.listing === 'object' ? enq.listing.title : 'Property'}
                        </p>
                      )}
                    </div>
                  );
                })
            }
          </div>
        )}
      </div>
    </div>
  );
}
