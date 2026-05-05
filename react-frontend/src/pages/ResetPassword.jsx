import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';

export default function ResetPassword() {
  const { token }     = useParams();
  const navigate      = useNavigate();
  const [form, setForm]       = useState({ password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('Passwords do not match');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password: form.password });
      navigate('/login', { state: { message: 'Password reset successful. Please sign in.' } });
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-10 text-center">
          <p className="section-label mb-2">Account Security</p>
          <h1 className="font-serif text-4xl font-light text-cream">New Password</h1>
        </div>

        <form onSubmit={handleSubmit} className="border border-[rgba(201,169,110,0.12)] p-8 space-y-6">
          <div>
            <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>New Password</label>
            <input
              type="password"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              required
              placeholder="At least 6 characters"
              className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none focus:border-gold transition-colors mt-1"
            />
          </div>

          <div>
            <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Confirm Password</label>
            <input
              type="password"
              value={form.confirm}
              onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))}
              required
              placeholder="Repeat your new password"
              className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none focus:border-gold transition-colors mt-1"
            />
          </div>

          {error && <p className="text-rust text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="btn-gold w-full py-3 disabled:opacity-50"
          >
            {loading ? 'Resetting…' : 'Reset Password'}
          </button>

          <p className="text-center text-warm/40 text-sm">
            <Link to="/login" className="text-gold hover:underline">Back to Login</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
