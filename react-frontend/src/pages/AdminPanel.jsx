import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

const ROLE_STYLE = {
  admin:  'bg-rust/20 text-rust',
  agent:  'bg-gold/20 text-gold',
  seller: 'bg-gold/10 text-gold/80',
  buyer:  'bg-sage/20 text-sage',
};

export default function AdminPanel() {
  const { showToast } = useToast();
  const [tab, setTab]             = useState('stats');
  const [stats, setStats]         = useState(null);
  const [users, setUsers]         = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/users'),
      api.get('/admin/enquiries'),
    ]).then(([s, u, e]) => {
      setStats(s.data);
      setUsers(u.data);
      setEnquiries(e.data);
    }).catch(() => showToast('Failed to load admin data.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const updateRole = async (id, role) => {
    await api.patch(`/admin/users/${id}/role`, { role });
    setUsers(prev => prev.map(u => (u._id === id || u.id === id) ? { ...u, role } : u));
    showToast('Role updated.');
  };

  const deleteUser = async (id) => {
    if (!confirm('Delete this user?')) return;
    await api.delete(`/admin/users/${id}`);
    setUsers(prev => prev.filter(u => u._id !== id && u.id !== id));
    showToast('User deleted.');
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-ink text-cream">
      <div className="pt-28 pb-10 px-8 md:px-14 border-b border-[rgba(201,169,110,0.12)]">
        <p className="section-label" style={{ color: '#b85c38' }}>Administration</p>
        <h1 className="section-title">Admin Panel</h1>
      </div>

      <div className="max-w-screen-xl mx-auto px-8 md:px-14 py-8">
        {/* Tabs */}
        <div className="flex gap-0 border-b border-[rgba(201,169,110,0.12)] mb-8">
          {[['stats','Overview'],['users','Users'],['enquiries','Enquiries']].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-6 py-3 text-[0.75rem] tracking-[0.12em] uppercase border-b-2 transition-all ${
                tab===k ? 'text-rust border-rust' : 'text-warm/50 border-transparent hover:text-warm'
              }`}>
              {l}
            </button>
          ))}
        </div>

        {/* Overview */}
        {tab === 'stats' && stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl">
            {[
              ['Total Users',    stats.totalUsers],
              ['Total Listings', stats.totalListings],
              ['Active Listings',stats.activeListings],
              ['Enquiries',      stats.totalEnquiries],
            ].map(([l, v]) => (
              <div key={l} className="bg-[#141412] border border-[rgba(201,169,110,0.1)] px-6 py-6">
                <p className="font-serif text-3xl font-semibold text-gold">{v ?? '—'}</p>
                <p className="text-warm/45 text-xs tracking-wide mt-2">{l}</p>
              </div>
            ))}
          </div>
        )}

        {/* Users */}
        {tab === 'users' && (
          <div className="space-y-2">
            {users.length === 0
              ? <p className="text-warm/30 text-center py-16">No users found.</p>
              : users.map(u => {
                  const uId = u._id?.toString() || u.id;
                  return (
                    <div key={uId} className="bg-[#141412] border border-[rgba(201,169,110,0.1)] flex items-center gap-4 px-5 py-4">
                      <div className="w-9 h-9 rounded-full bg-[#2a2a26] flex items-center justify-center font-serif text-gold shrink-0">
                        {u.name?.[0] || '?'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-cream text-sm font-medium">{u.name}</p>
                        <p className="text-warm/40 text-xs">{u.email}</p>
                      </div>
                      <span className={`text-[0.62rem] font-bold tracking-widest uppercase px-2 py-1 shrink-0 ${ROLE_STYLE[u.role] || ''}`}>
                        {u.role}
                      </span>
                      <select
                        value={u.role}
                        onChange={e => updateRole(uId, e.target.value)}
                        className="bg-[#1a1a17] border border-[rgba(201,169,110,0.2)] text-warm text-xs px-2 py-1.5 outline-none"
                      >
                        <option value="buyer">Buyer</option>
                        <option value="seller">Seller</option>
                        <option value="agent">Agent</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button onClick={() => deleteUser(uId)}
                        className="text-rust/60 text-xs hover:text-rust transition-colors shrink-0">Delete</button>
                    </div>
                  );
                })
            }
          </div>
        )}

        {/* Enquiries */}
        {tab === 'enquiries' && (
          <div className="space-y-3">
            {enquiries.length === 0
              ? <p className="text-warm/30 text-center py-16">No enquiries yet.</p>
              : enquiries.map(enq => {
                  const eId = enq._id?.toString() || enq.id;
                  return (
                    <div key={eId} className="bg-[#141412] border border-[rgba(201,169,110,0.1)] p-5">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-cream text-sm font-medium">
                          {enq.name} <span className="text-warm/40">— {enq.email}</span>
                        </p>
                        <span className={`text-[0.62rem] font-bold tracking-widest uppercase px-2 py-1 ${
                          enq.status === 'unread' ? 'bg-gold/20 text-gold' : 'bg-sage/20 text-sage'
                        }`}>{enq.status}</span>
                      </div>
                      <p className="text-warm/55 text-sm">{enq.message}</p>
                      {enq.listing && (
                        <p className="text-warm/30 text-xs mt-2">
                          {typeof enq.listing === 'object' ? enq.listing.title : ''}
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
