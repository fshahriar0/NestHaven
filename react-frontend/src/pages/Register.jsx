import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ROLES = [
  { value: 'buyer',  label: 'Buyer',  desc: 'Looking for a property' },
  { value: 'seller', label: 'Seller', desc: 'Selling my property' },
  { value: 'agent',  label: 'Agent',  desc: 'Listing properties professionally' },
];

export default function Register() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm]       = useState({ name: '', email: '', password: '', role: 'buyer', phone: '' });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim())                               e.name     = 'Name required';
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) e.email   = 'Valid email required';
    if (form.password.length < 6)                        e.password = 'Minimum 6 characters';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const result = await register(form);
      if (result.token) {
        // New account created and logged in
        showToast(`Welcome to NestHaven, ${result.name.split(' ')[0]}!`);
        navigate('/');
      } else {
        // Email already registered — backend sent notification to the address
        showToast('Check your email to complete registration.');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-4 pt-20 pb-10">
      <div className="w-full max-w-md">
        <div className="bg-off-white text-ink p-10 md:p-14">
          <Link to="/" className="font-serif text-2xl font-light tracking-wider text-ink block mb-1">
            Nest<span className="italic font-semibold">Haven</span>
          </Link>
          <p className="text-[0.72rem] tracking-widest uppercase text-[rgba(15,15,13,0.4)] mb-8">Join NestHaven today</p>

          <h2 className="font-serif text-3xl font-light mb-8 leading-tight">Create<br />Account</h2>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="reg-name" className="form-label">Full Name</label>
              <input id="reg-name" type="text" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})}
                placeholder="Your full name" className="input-field" autoComplete="name" />
              {errors.name && <p className="text-rust text-xs mt-1" role="alert">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="reg-email" className="form-label">Email Address</label>
              <input id="reg-email" type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})}
                placeholder="you@example.com" className="input-field" autoComplete="email" />
              {errors.email && <p className="text-rust text-xs mt-1" role="alert">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="reg-password" className="form-label">Password</label>
              <input id="reg-password" type="password" value={form.password} onChange={(e) => setForm({...form, password: e.target.value})}
                placeholder="Minimum 6 characters" className="input-field" autoComplete="new-password" />
              {errors.password && <p className="text-rust text-xs mt-1" role="alert">{errors.password}</p>}
            </div>

            <div>
              <label htmlFor="reg-phone" className="form-label">Phone (optional)</label>
              <input id="reg-phone" type="tel" value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})}
                placeholder="+358 …" className="input-field" autoComplete="tel" />
            </div>

            <div>
              <p className="form-label" id="reg-role-label">I am a</p>
              <div className="grid grid-cols-3 gap-2 mt-2" role="group" aria-labelledby="reg-role-label">
                {ROLES.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setForm({...form, role: r.value})}
                    aria-pressed={form.role === r.value}
                    className={`border py-3 px-3 text-left transition-all ${
                      form.role === r.value
                        ? 'border-ink bg-ink text-cream'
                        : 'border-[rgba(15,15,13,0.15)] hover:border-[rgba(15,15,13,0.4)]'
                    }`}
                  >
                    <p className="text-sm font-medium">{r.label}</p>
                    <p className="text-[0.63rem] opacity-60 mt-0.5 leading-tight">{r.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-ink text-cream py-4 text-[0.78rem] font-semibold tracking-widest uppercase hover:bg-gold hover:text-ink transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p className="text-center mt-6 text-sm text-[rgba(15,15,13,0.5)]">
            Already have an account?{' '}
            <Link to="/login" className="text-ink font-semibold border-b border-[rgba(15,15,13,0.3)] hover:border-gold transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
