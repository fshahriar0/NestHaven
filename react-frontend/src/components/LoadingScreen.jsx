import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LETTERS = 'NestHaven'.split('');

export default function LoadingScreen({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const DURATION = 2300;
    const INTERVAL = 16;
    const steps = DURATION / INTERVAL;
    let current = 0;

    const timer = setInterval(() => {
      current++;
      // Ease-out curve — starts fast, slows near 100
      const raw = current / steps;
      const eased = 1 - Math.pow(1 - raw, 2);
      const p = Math.min(Math.round(eased * 100), 100);
      setProgress(p);

      if (p >= 100) {
        clearInterval(timer);
        setTimeout(() => {
          setVisible(false);
          setTimeout(() => onComplete?.(), 650);
        }, 250);
      }
    }, INTERVAL);

    return () => clearInterval(timer);
  }, [onComplete]);

  const dismiss = () => {
    setVisible(false);
    setTimeout(() => onComplete?.(), 650);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[10000] flex flex-col items-center justify-center select-none"
          style={{ background: '#0c0f0a' }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
        >
          {/* Subtle radial glow */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse 60% 40% at 50% 50%, rgba(201,169,110,0.06) 0%, transparent 70%)',
            }}
          />

          {/* Logo letters */}
          <div className="flex items-baseline gap-0 mb-6" aria-label="NestHaven">
            {LETTERS.map((letter, i) => (
              <motion.span
                key={i}
                className={`font-serif leading-none ${
                  i < 4
                    ? 'text-[3.5rem] font-light text-gold tracking-wider'
                    : 'text-[3.5rem] italic font-semibold text-cream tracking-wider'
                }`}
                initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ delay: 0.1 + i * 0.055, duration: 0.45, ease: [0.25, 0.4, 0.25, 1] }}
              >
                {letter}
              </motion.span>
            ))}
          </div>

          <motion.p
            className="text-warm/35 text-[0.62rem] tracking-[0.35em] uppercase mb-14"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.65 }}
          >
            Finland's Premier Property Platform
          </motion.p>

          {/* Progress bar */}
          <motion.div
            className="relative w-52 h-px"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <div className="absolute inset-0 bg-[rgba(201,169,110,0.12)]" />
            <motion.div
              className="absolute left-0 top-0 h-full bg-gold"
              style={{ width: `${progress}%` }}
            />
            {/* Moving glow dot */}
            <motion.div
              className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-gold shadow-[0_0_8px_rgba(201,169,110,0.8)]"
              style={{ left: `calc(${progress}% - 3px)` }}
            />
          </motion.div>

          <motion.span
            className="mt-4 text-gold/40 text-[0.65rem] font-mono tracking-[0.2em]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            {String(progress).padStart(3, '0')}%
          </motion.span>

          {/* Skip */}
          <motion.button
            className="absolute bottom-8 right-8 text-warm/20 text-[0.62rem] tracking-[0.2em] uppercase hover:text-gold transition-colors"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0 }}
            onClick={dismiss}
          >
            Skip →
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
