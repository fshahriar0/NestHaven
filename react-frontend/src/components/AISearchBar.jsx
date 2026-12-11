import { useState } from 'react';
import { aiSearch, describeFilters } from '../api/aiSearch';
import useAISearchAvailable from '../hooks/useAISearchAvailable';

const EXAMPLES = [
  '2-bedroom flat in Vaasa under 900 a month with a balcony',
  'House with a sauna and garden in Espoo under 600k',
  'Cheapest studios for rent in Helsinki',
];

// Free-text property search. The backend asks Claude to turn the text into
// regular filters, which are then applied to the listing page.
export default function AISearchBar({ onApply, onClear }) {
  const available = useAISearchAvailable();
  const [query, setQuery]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [understood, setUnderstood] = useState(null);

  const submit = async (text) => {
    const q = text.trim();
    if (!q || loading) return;
    setLoading(true);
    setError('');
    try {
      const data = await aiSearch(q);
      setUnderstood(data.filters || {});
      onApply(data.filters || {});
    } catch (err) {
      setUnderstood(null);
      setError(err.response?.data?.message || 'AI search failed. Please try again or use the filters.');
    } finally {
      setLoading(false);
    }
  };

  const clear = () => {
    setQuery('');
    setUnderstood(null);
    setError('');
    onClear();
  };

  const chips = understood ? describeFilters(understood) : [];

  // Hidden entirely when the backend has no Claude API key configured
  if (!available) return null;

  return (
    <div className="mb-8 border border-[rgba(201,169,110,0.2)] bg-[#141412] p-5">
      <form
        onSubmit={(e) => { e.preventDefault(); submit(query); }}
        className="flex flex-col sm:flex-row gap-3"
      >
        <label htmlFor="ai-search" className="sr-only">Describe the home you are looking for</label>
        <input
          id="ai-search"
          type="text"
          value={query}
          maxLength={300}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Describe your ideal home, e.g. 2-bedroom flat in Vaasa under €900 with a balcony"
          className="flex-1 bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-4 py-3 outline-none focus:border-gold/60"
        />
        <button type="submit" disabled={loading || !query.trim()} className="btn-gold text-xs disabled:opacity-50">
          {loading ? 'Searching…' : 'AI Search'}
        </button>
      </form>

      {!understood && !error && (
        <div className="flex flex-wrap gap-2 mt-3">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => { setQuery(ex); submit(ex); }}
              className="text-[0.7rem] text-warm/50 border border-[rgba(201,169,110,0.12)] px-3 py-1 hover:text-gold hover:border-gold/40 transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>
      )}

      {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}

      {understood && (
        <div className="mt-3 flex flex-wrap items-center gap-2" aria-live="polite">
          <span className="text-[0.7rem] tracking-widest uppercase text-warm/40">Understood as</span>
          {chips.length
            ? chips.map((c) => (
                <span key={c} className="text-[0.72rem] text-gold border border-gold/40 px-2 py-0.5">{c}</span>
              ))
            : <span className="text-[0.72rem] text-warm/50">no specific filters — showing all listings</span>}
          <button type="button" onClick={clear} className="ml-auto text-[0.7rem] tracking-widest uppercase text-gold/60 hover:text-gold">
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
