import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Navbar() {
  const { user, logout, isAgent, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    showToast('You have been signed out.');
    navigate('/');
  };

  const navLink = 'text-warm text-[0.78rem] tracking-[0.12em] uppercase hover:text-gold transition-colors duration-300';
  const active = 'text-gold';

  return (
    <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${
      scrolled ? 'py-4 bg-[rgba(15,15,13,0.95)] shadow-2xl' : 'py-5 bg-[rgba(15,15,13,0.7)]'
    } backdrop-blur-xl border-b border-[rgba(201,169,110,0.2)] px-6 md:px-14`}>
      <div className="flex items-center justify-between max-w-screen-2xl mx-auto">

        {/* Logo */}
        <Link to="/" className="font-serif text-[1.7rem] font-light tracking-wider text-gold">
          Nest<span className="italic font-semibold">Haven</span>
        </Link>

        {/* Desktop nav */}
        <ul className="hidden md:flex items-center gap-8 list-none">
          <li><Link to="/properties?type=sale" className={`${navLink} ${location.search.includes('type=sale') ? active : ''}`}>Buy</Link></li>
          <li><Link to="/properties?type=rent" className={`${navLink} ${location.search.includes('type=rent') ? active : ''}`}>Rent</Link></li>
          <li><Link to="/properties?type=new" className={`${navLink} ${location.search.includes('type=new') ? active : ''}`}>New Builds</Link></li>
          <li><Link to="/agents" className={`${navLink} ${location.pathname === '/agents' ? active : ''}`}>Agents</Link></li>
          {user && <li><Link to="/favorites" className={`${navLink} ${location.pathname === '/favorites' ? active : ''}`}>Saved</Link></li>}
        </ul>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden md:block text-warm text-[0.8rem] tracking-wide">{user.name.split(' ')[0]}</span>
              {(isAgent || isAdmin) && (
                <Link to="/dashboard" className="btn-gold text-[0.72rem] px-4 py-2 hidden md:block">
                  Dashboard
                </Link>
              )}
              {isAdmin && (
                <Link to="/admin" className="hidden md:block text-[0.72rem] tracking-widest uppercase text-rust hover:text-gold transition-colors">
                  Admin
                </Link>
              )}
              <Link to="/profile" className="hidden md:block text-[0.72rem] tracking-widest uppercase text-warm/60 hover:text-gold transition-colors">
                Profile
              </Link>
              <button onClick={handleLogout} className="btn-outline text-[0.72rem] px-4 py-2 hidden md:block">
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-outline text-[0.72rem] px-4 py-2 hidden md:block">
                Sign In
              </Link>
              <Link to="/register" className="btn-gold text-[0.72rem] px-4 py-2">
                List Property
              </Link>
            </>
          )}

          {/* Mobile hamburger */}
          <button className="md:hidden text-warm ml-2" onClick={() => setMenuOpen(!menuOpen)}>
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden bg-[rgba(15,15,13,0.98)] border-t border-[rgba(201,169,110,0.15)] mt-4 px-6 py-6 flex flex-col gap-5">
          <Link to="/properties?type=sale" className={navLink} onClick={() => setMenuOpen(false)}>Buy</Link>
          <Link to="/properties?type=rent" className={navLink} onClick={() => setMenuOpen(false)}>Rent</Link>
          <Link to="/properties?type=new" className={navLink} onClick={() => setMenuOpen(false)}>New Builds</Link>
          <Link to="/agents" className={navLink} onClick={() => setMenuOpen(false)}>Agents</Link>
          {user && <Link to="/favorites" className={navLink} onClick={() => setMenuOpen(false)}>Saved</Link>}
          {(isAgent || isAdmin) && <Link to="/dashboard" className={navLink} onClick={() => setMenuOpen(false)}>Dashboard</Link>}
          {isAdmin && <Link to="/admin" className="text-rust text-[0.78rem] tracking-[0.12em] uppercase" onClick={() => setMenuOpen(false)}>Admin Panel</Link>}
          {user && <Link to="/profile" className={navLink} onClick={() => setMenuOpen(false)}>Profile</Link>}
          {user
            ? <button onClick={() => { handleLogout(); setMenuOpen(false); }} className="text-left text-warm text-[0.78rem] tracking-[0.12em] uppercase hover:text-gold">Sign Out</button>
            : <>
                <Link to="/login" className={navLink} onClick={() => setMenuOpen(false)}>Sign In</Link>
                <Link to="/register" className={navLink} onClick={() => setMenuOpen(false)}>Register</Link>
              </>
          }
        </div>
      )}
    </nav>
  );
}
