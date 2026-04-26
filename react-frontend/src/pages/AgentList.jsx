import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { normalizeAgent } from '../api/normalize';
import LoadingSpinner from '../components/LoadingSpinner';
import Footer from '../components/Footer';

const PLACEHOLDER_IMG = 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&q=80';

export default function AgentList() {
  const [agents, setAgents]   = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/agents')
      .then(r => setAgents(r.data.map(normalizeAgent)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-ink text-cream">
      <div className="pt-28 pb-10 px-8 md:px-14 border-b border-[rgba(201,169,110,0.12)]">
        <p className="section-label">Our Specialists</p>
        <h1 className="section-title">Expert Agents</h1>
      </div>

      <div className="max-w-screen-2xl mx-auto px-8 md:px-14 py-12">
        {loading
          ? <LoadingSpinner fullPage={false} />
          : agents.length === 0
            ? <p className="text-warm/40 text-center py-24">No agents registered yet.</p>
            : <div className="grid grid-cols-2 md:grid-cols-4 gap-0.5">
                {agents.map((agent) => (
                  <button
                    key={agent.id}
                    onClick={() => navigate(`/agents/${agent.id}`)}
                    className="group relative overflow-hidden aspect-[3/4] bg-[#1a1a17] text-left"
                  >
                    <div
                      className="absolute inset-0 bg-cover bg-center transition-all duration-500 group-hover:scale-105 filter grayscale-[25%] group-hover:grayscale-0"
                      style={{ backgroundImage: `url(${agent.avatar || PLACEHOLDER_IMG})` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[rgba(15,15,13,0.95)] via-[rgba(15,15,13,0.1)] to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5 translate-y-10 group-hover:translate-y-0 transition-transform duration-400">
                      <p className="font-serif text-xl font-light text-cream">{agent.name}</p>
                      <p className="text-gold text-[0.68rem] tracking-widest uppercase mt-1">Property Agent</p>
                      {agent.phone && <p className="text-warm/50 text-xs mt-2">{agent.phone}</p>}
                    </div>
                  </button>
                ))}
              </div>
        }
      </div>
      <Footer />
    </div>
  );
}
