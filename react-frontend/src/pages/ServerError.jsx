import { Link } from 'react-router-dom';

export default function ServerError() {
  return (
    <div className="min-h-screen bg-ink flex flex-col items-center justify-center text-center px-4">
      <p className="font-serif text-[10rem] font-light text-rust/20 leading-none mb-4">500</p>
      <h1 className="font-serif text-3xl font-light text-cream mb-3">Something Went Wrong</h1>
      <p className="text-warm/45 text-sm mb-10 max-w-xs">
        An unexpected server error occurred. Please try again in a moment.
      </p>
      <Link to="/" className="btn-gold px-8 py-3">Return Home</Link>
    </div>
  );
}
