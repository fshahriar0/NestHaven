import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { aiSearch, buildAssistantReply } from '../api/aiSearch';
import useAISearchAvailable from '../hooks/useAISearchAvailable';

// Each quick prompt runs a real AI search against current listings
const QUICK_QS = [
  { id: 1, label: '2BR for sale under €300k' },
  { id: 2, label: 'Homes with a sauna' },
  { id: 3, label: 'Villas with a garden' },
  { id: 4, label: 'Rentals in Helsinki under €1,500' },
  { id: 5, label: 'Pet-friendly flats for rent' },
];

// Animated typing dots
function TypingDots() {
  return (
    <div className="flex gap-1 items-center py-2 px-1">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-gold"
          animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.15 }}
        />
      ))}
    </div>
  );
}

// Typewriter effect
function TypewriterText({ text, active }) {
  const [shown, setShown] = useState(active ? '' : text);

  useEffect(() => {
    if (!active) { setShown(text); return; }
    setShown('');
    let i = 0;
    const t = setInterval(() => {
      setShown(text.slice(0, i + 1));
      i++;
      if (i >= text.length) clearInterval(t);
    }, 18);
    return () => clearInterval(t);
  }, [text, active]);

  return <>{shown}</>;
}

function Message({ msg }) {
  const typing = msg.role === 'ai' && msg.pending;
  const [done, setDone] = useState(!msg.fresh);

  // Reveal the action button once the typewriter has had time to finish
  useEffect(() => {
    if (!msg.fresh || msg.pending || msg.role !== 'ai') return;
    const t = setTimeout(() => setDone(true), Math.min(2500, (msg.text?.length || 0) * 18 + 200));
    return () => clearTimeout(t);
  }, [msg.fresh, msg.pending, msg.role, msg.text]);

  if (msg.role === 'user') {
    return (
      <div className="flex justify-end mb-3">
        <span
          className="bg-gold text-ink text-xs px-3.5 py-2 max-w-[80%] leading-relaxed"
          style={{ borderRadius: '10px 10px 2px 10px' }}
        >
          {msg.text}
        </span>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5 mb-4">
      <div className="w-5 h-5 rounded-full bg-gold flex-shrink-0 flex items-center justify-center mt-0.5 text-ink text-[9px]">
        ✦
      </div>
      <div className="flex-1 min-w-0">
        {typing ? (
          <TypingDots />
        ) : (
          <div>
            <p className="text-cream/85 text-xs leading-relaxed">
              <TypewriterText text={msg.text} active={msg.fresh} />
            </p>
            {done && msg.action && (
              <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                <Link
                  to={msg.action.to}
                  className="inline-flex items-center gap-1.5 mt-2.5 text-[0.62rem] tracking-widest uppercase text-gold border border-[rgba(201,169,110,0.25)] px-3 py-1.5 hover:bg-gold hover:text-ink transition-all"
                >
                  {msg.action.label} →
                </Link>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

let _id = 10;
const uid = () => ++_id;

export default function AIAssistant() {
  const available = useAISearchAvailable();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([{
    id: 0,
    role: 'ai',
    text: "Hello! I'm NestHaven AI. Describe the home you want — city, budget, bedrooms, sauna, balcony — and I'll search the current listings for you.",
    fresh: false,
  }]);
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  }, [msgs, open]);

  const [loading, setLoading] = useState(false);

  const reply = async (text) => {
    const q = text.trim();
    if (!q || loading) return;
    const pendingId = uid();
    setLoading(true);
    setMsgs(prev => [
      ...prev,
      { id: uid(), role: 'user', text: q, fresh: false },
      { id: pendingId, role: 'ai', pending: true, fresh: true },
    ]);

    let aiMsg;
    try {
      const result = await aiSearch(q);
      aiMsg = { ...buildAssistantReply(result), fresh: true };
    } catch (err) {
      aiMsg = {
        text: err.response?.data?.message || 'Sorry, the AI search is unavailable right now. You can still use the filters.',
        action: { label: 'Open filters', to: '/properties' },
        fresh: true,
      };
    } finally {
      setLoading(false);
    }
    setMsgs(prev => prev.map(m => (m.id === pendingId ? { id: pendingId, role: 'ai', ...aiMsg } : m)));
  };

  const handleQuick = (q) => reply(q.label);

  const handleSend = () => {
    const t = input.trim();
    if (!t || loading) return;
    reply(t);
    setInput('');
  };

  const showQuicks = msgs.length <= 2;

  // The assistant only searches listings with Claude, so hide it entirely
  // when the backend has no API key configured.
  if (!available) return null;

  return (
    <>
      {/* Floating button */}
      <div className="fixed bottom-6 right-6 z-[200]">
        <AnimatePresence mode="wait">
          {!open ? (
            <motion.div
              key="btn-open"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="relative"
            >
              <motion.div
                className="absolute inset-0 rounded-full bg-gold"
                animate={{ scale: [1, 1.65, 1.65], opacity: [0.4, 0, 0] }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'easeOut' }}
              />
              <motion.div
                className="absolute inset-0 rounded-full bg-gold"
                animate={{ scale: [1, 1.4, 1.4], opacity: [0.25, 0, 0] }}
                transition={{ repeat: Infinity, duration: 2.2, delay: 0.6, ease: 'easeOut' }}
              />
              <motion.button
                onClick={() => setOpen(true)}
                className="relative w-14 h-14 rounded-full bg-gold text-ink flex items-center justify-center shadow-[0_8px_32px_rgba(201,169,110,0.4)]"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.94 }}
                aria-label="Open AI assistant"
              >
                <span className="text-xl">✦</span>
              </motion.button>
              <motion.div
                className="absolute -top-8 right-0 bg-[rgba(12,15,10,0.9)] text-gold text-[0.6rem] tracking-[0.2em] uppercase px-2 py-1 pointer-events-none whitespace-nowrap border border-[rgba(201,169,110,0.2)]"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 }}
              >
                Ask AI
              </motion.div>
            </motion.div>
          ) : (
            <motion.button
              key="btn-close"
              onClick={() => setOpen(false)}
              className="w-14 h-14 rounded-full bg-gold text-ink flex items-center justify-center shadow-[0_8px_32px_rgba(201,169,110,0.4)]"
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              aria-label="Close AI assistant"
            >
              ✕
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed bottom-24 right-6 w-[330px] z-[199] flex flex-col overflow-hidden"
            initial={{ opacity: 0, scale: 0.85, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            style={{
              background: 'rgba(10, 13, 9, 0.95)',
              backdropFilter: 'blur(24px)',
              border: '1px solid rgba(201,169,110,0.18)',
              boxShadow: '0 24px 64px rgba(0,0,0,0.6), 0 0 0 1px rgba(201,169,110,0.08)',
            }}
          >
            {/* Header */}
            <div className="px-4 py-3.5 border-b border-[rgba(201,169,110,0.12)] flex-shrink-0">
              <div className="flex items-center gap-2">
                <motion.div
                  className="w-2 h-2 rounded-full bg-gold"
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ repeat: Infinity, duration: 1.8 }}
                />
                <span className="font-serif text-cream text-sm tracking-wide">NestHaven AI</span>
                <span className="ml-auto text-[0.58rem] text-gold/50 tracking-[0.15em] uppercase">✦ Live</span>
              </div>
              <p className="text-warm/30 text-[0.6rem] tracking-wider mt-0.5">Searches live NestHaven listings with Claude</p>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-3" style={{ maxHeight: '240px', minHeight: '120px' }}>
              {msgs.map(m => <Message key={m.id} msg={m} />)}
              <div ref={bottomRef} />
            </div>

            {/* Try a search */}
            <AnimatePresence>
              {showQuicks && (
                <motion.div
                  className="px-4 pb-3 flex-shrink-0"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <p className="text-[0.58rem] tracking-[0.2em] uppercase text-warm/25 mb-2">Try a search</p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_QS.map(q => (
                      <button
                        key={q.id}
                        onClick={() => handleQuick(q)}
                        className="text-[0.6rem] tracking-wide border border-[rgba(201,169,110,0.2)] text-warm/55 px-2.5 py-1.5 hover:border-gold hover:text-gold transition-all"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Input */}
            <div className="px-3 py-3 border-t border-[rgba(201,169,110,0.1)] flex-shrink-0">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  placeholder="e.g. 3-bedroom house in Espoo with a garden"
                  maxLength={300}
                  className="flex-1 bg-[rgba(255,255,255,0.03)] border border-[rgba(201,169,110,0.12)] text-cream text-[0.72rem] px-3 py-2 outline-none focus:border-gold transition-colors placeholder:text-warm/20"
                />
                <button
                  onClick={handleSend}
                  disabled={loading}
                  className="bg-gold text-ink px-3 py-2 hover:bg-[#e8c97a] transition-colors text-sm font-semibold disabled:opacity-50"
                  aria-label="Send message"
                >
                  →
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
