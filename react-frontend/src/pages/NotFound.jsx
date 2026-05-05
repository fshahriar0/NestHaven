import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-ink flex flex-col items-center justify-center text-center px-4">
      <p className="font-serif text-[10rem] font-light text-gold/10 leading-none mb-4">404</p>
      <h1 className="font-serif text-3xl font-light text-cream mb-3">Page Not Found</h1>
      <p className="text-warm/45 text-sm mb-10 max-w-xs">
        The page you are looking for may have been moved, deleted, or never existed.
      </p>
      <div className="flex gap-4">
        <Link to="/" className="btn-gold px-8 py-3">Return Home</Link>
        <Link to="/properties" className="btn-outline px-8 py-3">Browse Properties</Link>
      </div>
    </div>
  );
}
