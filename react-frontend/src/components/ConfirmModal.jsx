import { useEffect } from 'react';

export default function ConfirmModal({ message, confirmLabel = 'Yes, Delete', onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(10,10,9,0.85)] backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        className="bg-[#141412] border border-[rgba(201,169,110,0.2)] p-8 max-w-sm w-full mx-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-cream text-base leading-relaxed mb-8">{message}</p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            className="flex-1 bg-rust text-white text-[0.72rem] tracking-widest uppercase py-3 hover:bg-[#b85c38] transition-colors"
          >
            {confirmLabel}
          </button>
          <button onClick={onCancel} className="flex-1 btn-outline text-[0.72rem] py-3">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
