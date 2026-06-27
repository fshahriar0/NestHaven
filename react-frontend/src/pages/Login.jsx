import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname;

  const [form, setForm]       = useState({ email: '', password: '' });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Valid email required';
    if (!form.password) e.password = 'Password required';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      showToast(`Welcome back, ${user.name.split(' ')[0]}!`);
      const defaultDest = ['seller', 'agent', 'admin'].includes(user.role) ? '/dashboard' : '/';
      navigate(from || defaultDest, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid credentials';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-4 pt-20">
      <div className="w-full max-w-md">
        {/* Panel */}
        <div className="bg-off-white text-ink p-10 md:p-14">
          <Link to="/" className="font-serif text-2xl font-light tracking-wider text-ink block mb-1">
            Nest<span className="italic font-semibold">Haven</span>
          </Link>
          <p className="text-[0.72rem] tracking-widest uppercase text-[rgba(15,15,13,0.4)] mb-8">Sign in to your account</p>

          <h2 className="font-serif text-3xl font-light mb-8 leading-tight">Welcome<br />Back</h2>

          {/* Success message after password reset */}
          {location.state?.message && (
            <div className="mb-6 bg-[rgba(122,140,110,0.12)] border-l-2 border-sage px-4 py-3 text-sm text-[rgba(15,15,13,0.7)]">
              {location.state.message}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="login-email" className="form-label">Email Address</label>
              <input
                id="login-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({...form, email: e.target.value})}
                placeholder="you@example.com"
                className="input-field"
                autoComplete="email"
              />
              {errors.email && <p className="text-rust text-xs mt-1" role="alert">{errors.email}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-password" className="form-label mb-0">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-[0.72rem] text-[rgba(15,15,13,0.45)] hover:text-ink transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                value={form.password}
                onChange={(e) => setForm({...form, password: e.target.value})}
                placeholder="Your password"
                className="input-field"
                autoComplete="current-password"
              />
              {errors.password && <p className="text-rust text-xs mt-1">{errors.password}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-ink text-cream py-4 text-[0.78rem] font-semibold tracking-widest uppercase hover:bg-gold hover:text-ink transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p className="text-center mt-6 text-sm text-[rgba(15,15,13,0.5)]">
            Don't have an account?{' '}
            <Link to="/register" className="text-ink font-semibold border-b border-[rgba(15,15,13,0.3)] hover:border-gold transition-colors">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
