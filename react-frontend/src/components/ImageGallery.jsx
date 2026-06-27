import { useState } from 'react';

const PLACEHOLDER = 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=900&q=80';

export default function ImageGallery({ images = [] }) {
  const imgs = images.length > 0 ? images : [PLACEHOLDER];
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  const prev = () => setActive((a) => (a === 0 ? imgs.length - 1 : a - 1));
  const next = () => setActive((a) => (a === imgs.length - 1 ? 0 : a + 1));

  return (
    <>
      {/* Main image */}
      <div
        className="relative overflow-hidden bg-[#1a1a17] cursor-zoom-in"
        onClick={() => setLightbox(true)}
        role="button"
        aria-label="Open image in fullscreen"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && setLightbox(true)}
      >
        <img
          src={imgs[active]}
          alt={`Property image ${active + 1} of ${imgs.length}`}
          className="w-full h-[480px] object-cover transition-opacity duration-300"
          onError={(e) => { e.target.src = PLACEHOLDER; }}
        />
        {imgs.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); prev(); }}
              aria-label="Previous image"
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[rgba(15,15,13,0.7)] text-cream flex items-center justify-center hover:bg-gold hover:text-ink transition-all">
              ‹
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); next(); }}
              aria-label="Next image"
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[rgba(15,15,13,0.7)] text-cream flex items-center justify-center hover:bg-gold hover:text-ink transition-all">
              ›
            </button>
            <div className="absolute bottom-4 right-4 bg-[rgba(15,15,13,0.7)] text-cream text-xs px-3 py-1 tracking-wider" aria-live="polite">
              {active + 1} / {imgs.length}
            </div>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {imgs.length > 1 && (
        <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
          {imgs.map((img, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              aria-label={`View image ${i + 1}`}
              aria-current={i === active ? 'true' : undefined}
              className={`flex-shrink-0 w-20 h-14 overflow-hidden border-2 transition-all ${
                i === active ? 'border-gold' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <img src={img} alt="" aria-hidden="true" className="w-full h-full object-cover"
                onError={(e) => { e.target.src = PLACEHOLDER; }} />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[300] bg-[rgba(0,0,0,0.95)] flex items-center justify-center"
          onClick={() => setLightbox(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Property image lightbox"
        >
          <button
            onClick={() => setLightbox(false)}
            aria-label="Close image viewer"
            className="absolute top-6 right-8 text-cream text-3xl hover:text-gold">×</button>
          {imgs.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prev(); }}
                aria-label="Previous image"
                className="absolute left-6 text-cream text-4xl hover:text-gold">‹</button>
              <button
                onClick={(e) => { e.stopPropagation(); next(); }}
                aria-label="Next image"
                className="absolute right-6 text-cream text-4xl hover:text-gold">›</button>
            </>
          )}
          <img
            src={imgs[active]}
            alt={`Property image ${active + 1} of ${imgs.length}`}
            className="max-w-[90vw] max-h-[85vh] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
