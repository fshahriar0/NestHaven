import { useState, useEffect } from 'react';
import api from '../api/axios';
import { normalizeProperty } from '../api/normalize';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';

const ROLE_STYLE = {
  admin:  'bg-rust/20 text-rust',
  agent:  'bg-gold/20 text-gold',
  seller: 'bg-gold/10 text-gold/80',
  buyer:  'bg-sage/20 text-sage',
};

const APPROVAL_STYLE = {
  pending:  'bg-gold/20 text-gold',
  approved: 'bg-sage/20 text-sage',
  rejected: 'bg-rust/20 text-rust',
};

export default function AdminPanel() {
  const { showToast } = useToast();
  const [tab, setTab]         = useState('stats');
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]     = useState(null);

  // ── Users tab ──────────────────────────────────────────────────────────────
  const [userSearch, setUserSearch]     = useState('');
  const [debSearch, setDebSearch]       = useState('');
  const [userPage, setUserPage]         = useState(0);
  const [userData, setUserData]         = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [usersLoading, setUsersLoading] = useState(false);

  // ── Listings tab ───────────────────────────────────────────────────────────
  const [listingFilter, setListingFilter]     = useState('pending');
  const [listingPage, setListingPage]         = useState(0);
  const [listingData, setListingData]         = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [listingsLoading, setListingsLoading] = useState(false);

  // ── Enquiries tab ──────────────────────────────────────────────────────────
  const [enqPage, setEnqPage]       = useState(0);
  const [enqData, setEnqData]       = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [enqLoading, setEnqLoading] = useState(false);

  const refreshStats = () => api.get('/admin/stats').then(r => setStats(r.data)).catch(() => {});

  // Load stats once on mount
  useEffect(() => {
    api.get('/admin/stats')
      .then(r => setStats(r.data))
      .catch(() => showToast('Failed to load admin stats.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  // Debounce user search
  useEffect(() => {
    const t = setTimeout(() => { setDebSearch(userSearch); setUserPage(0); }, 300);
    return () => clearTimeout(t);
  }, [userSearch]);

  useEffect(() => {
    if (tab !== 'users') return;
    setUsersLoading(true);
    const params = new URLSearchParams({ page: userPage, limit: 20 });
    if (debSearch.trim()) params.set('search', debSearch.trim());
    api.get(`/admin/users?${params}`)
      .then(r => setUserData(r.data))
      .catch(() => showToast('Failed to load users.', 'error'))
      .finally(() => setUsersLoading(false));
  }, [tab, userPage, debSearch]);

  useEffect(() => {
    if (tab !== 'listings') return;
    setListingsLoading(true);
    const params = new URLSearchParams({ page: listingPage, limit: 20 });
    if (listingFilter) params.set('approvalStatus', listingFilter);
    api.get(`/admin/listings?${params}`)
      .then(r => setListingData(r.data))
      .catch(() => showToast('Failed to load listings.', 'error'))
      .finally(() => setListingsLoading(false));
  }, [tab, listingPage, listingFilter]);

  useEffect(() => {
    if (tab !== 'enquiries') return;
    setEnqLoading(true);
    api.get(`/admin/enquiries?page=${enqPage}&limit=20`)
      .then(r => setEnqData(r.data))
      .catch(() => showToast('Failed to load enquiries.', 'error'))
      .finally(() => setEnqLoading(false));
  }, [tab, enqPage]);

  const updateRole = async (id, role) => {
    try {
      await api.patch(`/admin/users/${id}/role`, { role });
      setUserData(prev => ({
        ...prev,
        content: prev.content.map(u => (u._id === id || u.id === id) ? { ...u, role } : u),
      }));
      showToast('Role updated.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update role.', 'error');
    }
  };

  const handleVerifyAgent = async (id, action) => {
    try {
      await api.patch(`/admin/users/${id}/${action}`);
      setUserData(prev => ({
        ...prev,
        content: prev.content.map(u => {
          if (u._id !== id && u.id !== id) return u;
          return { ...u, agentVerificationStatus: action === 'verify' ? 'approved' : 'rejected', agentVerified: action === 'verify' };
        }),
      }));
      showToast(action === 'verify' ? 'Agent approved.' : 'Agent rejected.');
      refreshStats();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed.', 'error');
    }
  };

  const handleListingModeration = async (id, action) => {
    try {
      await api.patch(`/admin/listings/${id}/${action}`);
      setListingData(prev => ({
        ...prev,
        content: prev.content.map(l => {
          if (l._id !== id && l.id !== id) return l;
          return { ...l, approvalStatus: action === 'approve' ? 'approved' : 'rejected' };
        }),
      }));
      showToast(action === 'approve' ? 'Listing approved — now live.' : 'Listing rejected.');
      refreshStats();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed.', 'error');
    }
  };

  const requestDeleteUser = (id) => setModal({
    message: 'Permanently deactivate this user account?',
    action: async () => {
      await api.delete(`/admin/users/${id}`);
      setUserData(prev => ({ ...prev, content: prev.content.filter(u => u._id !== id && u.id !== id) }));
      showToast('User deactivated.');
    },
  });

  const requestDeleteListing = (id) => setModal({
    message: 'Force-delete this listing? This cannot be undone.',
    action: async () => {
      await api.delete(`/listings/${id}`);
      setListingData(prev => ({ ...prev, content: prev.content.filter(l => l._id !== id && l.id !== id) }));
      showToast('Listing deleted.');
    },
  });

  if (loading) return <LoadingSpinner />;

  const TABS = [
    ['stats',     'Overview'],
    ['users',     'Users'],
    ['listings',  `Listings${stats?.pendingListings ? ` (${stats.pendingListings})` : ''}`],
    ['enquiries', 'Enquiries'],
  ];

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
        <p className="section-label" style={{ color: '#b85c38' }}>Administration</p>
        <h1 className="section-title">Admin Panel</h1>
      </div>

      <div className="max-w-screen-xl mx-auto px-8 md:px-14 py-8">
        <div className="flex gap-0 border-b border-[rgba(201,169,110,0.12)] mb-8 overflow-x-auto">
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-6 py-3 text-[0.75rem] tracking-[0.12em] uppercase border-b-2 transition-all whitespace-nowrap ${
                tab === k ? 'text-rust border-rust' : 'text-warm/50 border-transparent hover:text-warm'
              }`}>
              {l}
            </button>
          ))}
        </div>

        {/* ── Overview ── */}
        {tab === 'stats' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl">
              {[
                ['Total Users',     stats.totalUsers],
                ['Total Listings',  stats.totalListings],
                ['Active Listings', stats.activeListings],
                ['Enquiries',       stats.totalEnquiries],
              ].map(([l, v]) => (
                <div key={l} className="bg-[#141412] border border-[rgba(201,169,110,0.1)] px-6 py-6">
                  <p className="font-serif text-3xl font-semibold text-gold">{v ?? '—'}</p>
                  <p className="text-warm/45 text-xs tracking-wide mt-2">{l}</p>
                </div>
              ))}
            </div>
            {(stats.pendingListings > 0 || stats.pendingAgents > 0) && (
              <div className="flex flex-wrap gap-3 max-w-3xl">
                {stats.pendingListings > 0 && (
                  <button onClick={() => { setTab('listings'); setListingFilter('pending'); }}
                    className="bg-gold/10 border border-gold/30 text-gold text-xs px-4 py-2 hover:bg-gold/20 transition-all">
                    {stats.pendingListings} listing{stats.pendingListings !== 1 ? 's' : ''} awaiting approval →
                  </button>
                )}
                {stats.pendingAgents > 0 && (
                  <button onClick={() => setTab('users')}
                    className="bg-rust/10 border border-rust/30 text-rust text-xs px-4 py-2 hover:bg-rust/20 transition-all">
                    {stats.pendingAgents} agent{stats.pendingAgents !== 1 ? 's' : ''} awaiting verification →
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Users ── */}
        {tab === 'users' && (
          <div>
            <div className="mb-4 max-w-sm">
              <input type="text" value={userSearch} onChange={e => setUserSearch(e.target.value)}
                placeholder="Search by name or email…"
                className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2 outline-none focus:border-gold transition-colors" />
            </div>
            <p className="text-warm/30 text-xs mb-3">{userData.totalElements} user{userData.totalElements !== 1 ? 's' : ''}</p>
            {usersLoading ? <LoadingSpinner fullPage={false} /> : (
              <>
                <div className="space-y-2">
                  {userData.content.length === 0
                    ? <p className="text-warm/30 text-center py-16">No users found.</p>
                    : userData.content.map(u => {
                        const uId = u._id?.toString() || u.id;
                        const isPendingAgent = u.role === 'agent' && u.agentVerificationStatus === 'pending';
                        return (
                          <div key={uId} className={`bg-[#141412] border flex flex-wrap items-center gap-3 px-5 py-4 ${
                            isPendingAgent ? 'border-gold/40' : 'border-[rgba(201,169,110,0.1)]'
                          }`}>
                            <div className="w-9 h-9 rounded-full bg-[#2a2a26] flex items-center justify-center font-serif text-gold shrink-0">
                              {u.name?.[0] || '?'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-cream text-sm font-medium">{u.name}</p>
                              <p className="text-warm/40 text-xs truncate">{u.email}</p>
                              {u.agentVerificationStatus && (
                                <span className={`text-[0.58rem] font-bold tracking-widest uppercase px-1.5 py-0.5 mt-1 inline-block ${APPROVAL_STYLE[u.agentVerificationStatus]}`}>
                                  Agent: {u.agentVerificationStatus}
                                </span>
                              )}
                            </div>
                            <span className={`text-[0.62rem] font-bold tracking-widest uppercase px-2 py-1 shrink-0 ${ROLE_STYLE[u.role] || ''}`}>
                              {u.role}
                            </span>
                            {isPendingAgent && (
                              <div className="flex gap-1 shrink-0">
                                <button onClick={() => handleVerifyAgent(uId, 'verify')}
                                  className="text-[0.62rem] tracking-wider uppercase px-2 py-1 bg-sage/20 text-sage hover:bg-sage/30 transition-all">
                                  Approve
                                </button>
                                <button onClick={() => handleVerifyAgent(uId, 'reject')}
                                  className="text-[0.62rem] tracking-wider uppercase px-2 py-1 bg-rust/20 text-rust hover:bg-rust/30 transition-all">
                                  Reject
                                </button>
                              </div>
                            )}
                            <select value={u.role} onChange={e => updateRole(uId, e.target.value)}
                              className="bg-[#1a1a17] border border-[rgba(201,169,110,0.2)] text-warm text-xs px-2 py-1.5 outline-none">
                              <option value="buyer">Buyer</option>
                              <option value="seller">Seller</option>
                              <option value="agent">Agent</option>
                              <option value="admin">Admin</option>
                            </select>
                            <button onClick={() => requestDeleteUser(uId)}
                              className="text-rust/60 text-xs hover:text-rust transition-colors shrink-0">Delete</button>
                          </div>
                        );
                      })
                  }
                </div>
                {userData.totalPages > 1 && (
                  <Pagination page={userPage} totalPages={userData.totalPages} onPageChange={setUserPage} />
                )}
              </>
            )}
          </div>
        )}

        {/* ── Listings ── */}
        {tab === 'listings' && (
          <div>
            <div className="flex gap-2 mb-4 flex-wrap">
              {[['pending','Pending'], ['approved','Approved'], ['rejected','Rejected'], ['','All']].map(([val, label]) => (
                <button key={val} onClick={() => { setListingFilter(val); setListingPage(0); }}
                  className={`text-[0.72rem] tracking-wider uppercase px-4 py-2 border transition-all ${
                    listingFilter === val ? 'border-gold text-gold' : 'border-[rgba(201,169,110,0.2)] text-warm/50 hover:border-gold/40'
                  }`}>{label}
                </button>
              ))}
            </div>
            <p className="text-warm/30 text-xs mb-3">{listingData.totalElements ?? 0} listing{listingData.totalElements !== 1 ? 's' : ''}</p>
            {listingsLoading ? <LoadingSpinner fullPage={false} /> : (
              <>
                <div className="space-y-2">
                  {(listingData.content || []).length === 0
                    ? <p className="text-warm/30 text-center py-16">No listings found.</p>
                    : (listingData.content || []).map(raw => {
                        const p   = normalizeProperty(raw);
                        const pId = p.id || p._id?.toString();
                        return (
                          <div key={pId} className="bg-[#141412] border border-[rgba(201,169,110,0.1)] flex flex-wrap items-center gap-4 p-4">
                            <div className="w-16 h-12 shrink-0 overflow-hidden bg-[#2a2a26]">
                              {p.primaryImage
                                ? <img src={p.primaryImage} alt="" className="w-full h-full object-cover" />
                                : <div className="w-full h-full bg-[#2a2a26]" />
                              }
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-cream text-sm font-medium truncate">{p.title}</p>
                              <p className="text-warm/40 text-xs">{p.city} · {p.agent?.name || 'Unknown'}</p>
                            </div>
                            <p className="font-serif text-gold shrink-0 hidden sm:block">
                              €{Number(p.price).toLocaleString('fi-FI')}
                            </p>
                            <span className={`text-[0.62rem] font-bold tracking-widest uppercase px-2 py-1 shrink-0 ${
                              APPROVAL_STYLE[raw.approvalStatus] || ''
                            }`}>{raw.approvalStatus}</span>
                            {raw.approvalStatus === 'pending' && (
                              <div className="flex gap-1 shrink-0">
                                <button onClick={() => handleListingModeration(pId, 'approve')}
                                  className="text-[0.62rem] tracking-wider uppercase px-2 py-1 bg-sage/20 text-sage hover:bg-sage/30 transition-all">
                                  Approve
                                </button>
                                <button onClick={() => handleListingModeration(pId, 'reject')}
                                  className="text-[0.62rem] tracking-wider uppercase px-2 py-1 bg-rust/20 text-rust hover:bg-rust/30 transition-all">
                                  Reject
                                </button>
                              </div>
                            )}
                            <button onClick={() => requestDeleteListing(pId)}
                              className="text-rust/60 text-xs hover:text-rust transition-colors shrink-0">Delete</button>
                          </div>
                        );
                      })
                  }
                </div>
                {listingData.totalPages > 1 && (
                  <Pagination page={listingPage} totalPages={listingData.totalPages} onPageChange={setListingPage} />
                )}
              </>
            )}
          </div>
        )}

        {/* ── Enquiries ── */}
        {tab === 'enquiries' && (
          <div>
            <p className="text-warm/30 text-xs mb-3">{enqData.totalElements ?? 0} enquir{enqData.totalElements !== 1 ? 'ies' : 'y'}</p>
            {enqLoading ? <LoadingSpinner fullPage={false} /> : (
              <>
                <div className="space-y-3">
                  {(enqData.content || []).length === 0
                    ? <p className="text-warm/30 text-center py-16">No enquiries yet.</p>
                    : (enqData.content || []).map(enq => {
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
                            {enq.listing && typeof enq.listing === 'object' && (
                              <p className="text-warm/30 text-xs mt-2">{enq.listing.title}</p>
                            )}
                          </div>
                        );
                      })
                  }
                </div>
                {enqData.totalPages > 1 && (
                  <Pagination page={enqPage} totalPages={enqData.totalPages} onPageChange={setEnqPage} />
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
