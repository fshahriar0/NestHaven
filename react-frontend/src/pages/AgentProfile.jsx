import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { normalizeAgent, normalizeProperty } from '../api/normalize';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PropertyCard from '../components/PropertyCard';
import LoadingSpinner from '../components/LoadingSpinner';
import Footer from '../components/Footer';

function StarRating({ value, onChange, readonly = false }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1,2,3,4,5].map(n => (
        <button
          key={n}
          type="button"
          disabled={readonly}
          onClick={() => !readonly && onChange?.(n)}
          onMouseEnter={() => !readonly && setHovered(n)}
          onMouseLeave={() => !readonly && setHovered(0)}
          className={`text-2xl transition-colors ${readonly ? 'cursor-default' : 'cursor-pointer'} ${
            n <= (hovered || value) ? 'text-gold' : 'text-gold/20'
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function AgentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [agent, setAgent]           = useState(null);
  const [properties, setProperties] = useState([]);
  const [reviews, setReviews]       = useState([]);
  const [avgRating, setAvgRating]   = useState(0);
  const [loading, setLoading]       = useState(true);

  const [reviewForm, setReviewForm]   = useState({ rating: 0, comment: '' });
  const [submitting, setSubmitting]   = useState(false);
  const [showForm, setShowForm]       = useState(false);

  const loadReviews = () =>
    api.get(`/agents/${id}/reviews`).then(r => {
      setReviews(r.data.reviews || []);
      setAvgRating(r.data.averageRating || 0);
    }).catch(() => {});

  useEffect(() => {
    Promise.all([
      api.get(`/agents/${id}`),
      api.get(`/agents/${id}/listings`),
    ]).then(([a, p]) => {
      setAgent(normalizeAgent(a.data));
      setProperties(p.data.map(normalizeProperty));
    }).catch(() => navigate('/agents', { replace: true }))
      .finally(() => setLoading(false));

    loadReviews();
  }, [id, navigate]);

  const submitReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.rating) { showToast('Please select a star rating.', 'error'); return; }
    setSubmitting(true);
    try {
      await api.post(`/agents/${id}/reviews`, reviewForm);
      showToast('Review submitted!');
      setShowForm(false);
      setReviewForm({ rating: 0, comment: '' });
      await loadReviews();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!agent)  return null;

  const canReview = user && user._id !== id && user.id !== id;

  return (
    <div className="min-h-screen bg-ink text-cream">
      {/* Hero */}
      <div className="pt-28 pb-16 px-8 md:px-14 border-b border-[rgba(201,169,110,0.12)]">
        <div className="max-w-4xl flex items-center gap-8">
          <div className="w-24 h-24 rounded-full overflow-hidden bg-[#2a2a26] shrink-0 border-2 border-[rgba(201,169,110,0.25)]">
            {agent.avatar
              ? <img src={agent.avatar} alt={agent.name} className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center text-gold font-serif text-3xl">
                  {agent.name?.[0] || 'A'}
                </div>
            }
          </div>
          <div>
            <p className="section-label">Property Agent</p>
            <h1 className="font-serif text-3xl font-light">{agent.name}</h1>
            {reviews.length > 0 && (
              <div className="flex items-center gap-2 mt-2">
                <StarRating value={Math.round(avgRating)} readonly />
                <span className="text-gold text-sm font-semibold">{avgRating.toFixed(1)}</span>
                <span className="text-warm/40 text-xs">({reviews.length} review{reviews.length !== 1 ? 's' : ''})</span>
              </div>
            )}
            <div className="flex gap-6 mt-4">
              {agent.email && (
                <a href={`mailto:${agent.email}`} className="text-gold/70 text-xs hover:text-gold transition-colors">{agent.email}</a>
              )}
              {agent.phone && (
                <a href={`tel:${agent.phone}`} className="text-gold/70 text-xs hover:text-gold transition-colors">{agent.phone}</a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Listings */}
      <div className="px-8 md:px-14 py-12 max-w-screen-2xl mx-auto">
        <div className="mb-8">
          <p className="section-label">Current Portfolio</p>
          <h2 className="section-title">{agent.name.split(' ')[0]}'s Listings</h2>
        </div>
        {properties.length === 0
          ? <p className="text-warm/35 py-16 text-center">No active listings from this agent.</p>
          : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0.5">
              {properties.map(p => <PropertyCard key={p.id} property={p} />)}
            </div>
        }
      </div>

      {/* Reviews */}
      <div className="px-8 md:px-14 pb-16 max-w-screen-xl mx-auto">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="section-label">Client Feedback</p>
            <h2 className="section-title">Reviews</h2>
          </div>
          {canReview && !showForm && (
            <button onClick={() => setShowForm(true)} className="btn-gold px-6 py-2.5 text-sm">
              Write a Review
            </button>
          )}
        </div>

        {/* Review form */}
        {showForm && canReview && (
          <form onSubmit={submitReview} className="border border-[rgba(201,169,110,0.2)] p-6 mb-8 space-y-4">
            <h3 className="font-serif text-lg font-light text-gold">Your Review</h3>
            <div>
              <label className="text-warm/50 text-xs tracking-wider uppercase block mb-2">Rating</label>
              <StarRating value={reviewForm.rating} onChange={r => setReviewForm(f => ({ ...f, rating: r }))} />
            </div>
            <div>
              <label className="text-warm/50 text-xs tracking-wider uppercase block mb-2">Comment (optional)</label>
              <textarea
                value={reviewForm.comment}
                onChange={e => setReviewForm(f => ({ ...f, comment: e.target.value }))}
                rows={3}
                maxLength={1000}
                placeholder="Share your experience with this agent…"
                className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none focus:border-gold transition-colors resize-none"
              />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={submitting} className="btn-gold px-6 py-2.5 text-sm disabled:opacity-50">
                {submitting ? 'Submitting…' : 'Submit Review'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-outline px-6 py-2.5 text-sm">
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Review list */}
        {reviews.length === 0 ? (
          <div className="text-center py-16 border border-[rgba(201,169,110,0.08)]">
            <p className="text-warm/35">No reviews yet. Be the first to review this agent.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map(r => (
              <div key={r._id} className="border border-[rgba(201,169,110,0.1)] p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-full bg-[#2a2a26] flex items-center justify-center font-serif text-gold text-sm shrink-0">
                    {r.reviewer?.name?.[0] || '?'}
                  </div>
                  <div className="flex-1">
                    <p className="text-cream text-sm font-medium">{r.reviewer?.name || 'Anonymous'}</p>
                    <p className="text-warm/30 text-xs">{new Date(r.createdAt).toLocaleDateString('fi-FI')}</p>
                  </div>
                  <StarRating value={r.rating} readonly />
                </div>
                {r.comment && <p className="text-warm/60 text-sm leading-relaxed">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
