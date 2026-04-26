import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { normalizeAgent, normalizeProperty } from '../api/normalize';
import PropertyCard from '../components/PropertyCard';
import LoadingSpinner from '../components/LoadingSpinner';
import Footer from '../components/Footer';

export default function AgentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [agent, setAgent]           = useState(null);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/agents/${id}`),
      api.get(`/agents/${id}/listings`),
    ]).then(([a, p]) => {
      setAgent(normalizeAgent(a.data));
      setProperties(p.data.map(normalizeProperty));
    }).catch(() => navigate('/agents', { replace: true }))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) return <LoadingSpinner />;
  if (!agent)  return null;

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
      <Footer />
    </div>
  );
}
