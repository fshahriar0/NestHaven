export default function LoadingSpinner({ fullPage = true }) {
  if (!fullPage) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-2 border-[rgba(201,169,110,0.2)] border-t-gold rounded-full animate-spin" />
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-ink flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-[rgba(201,169,110,0.2)] border-t-gold rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gold/60 text-xs tracking-widest uppercase">Loading</p>
      </div>
    </div>
  );
}
