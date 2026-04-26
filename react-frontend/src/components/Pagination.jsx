export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i);

  return (
    <div className="flex items-center justify-center gap-2 mt-12">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page === 0}
        className="w-9 h-9 flex items-center justify-center border border-[rgba(201,169,110,0.25)] text-warm hover:border-gold hover:text-gold transition-all disabled:opacity-30 disabled:cursor-not-allowed"
      >
        ‹
      </button>

      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          className={`w-9 h-9 flex items-center justify-center text-sm transition-all border ${
            p === page
              ? 'bg-gold text-ink border-gold'
              : 'border-[rgba(201,169,110,0.25)] text-warm hover:border-gold hover:text-gold'
          }`}
        >
          {p + 1}
        </button>
      ))}

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages - 1}
        className="w-9 h-9 flex items-center justify-center border border-[rgba(201,169,110,0.25)] text-warm hover:border-gold hover:text-gold transition-all disabled:opacity-30 disabled:cursor-not-allowed"
      >
        ›
      </button>
    </div>
  );
}
