import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';

export default function VerifyEmail() {
  const { token }   = useParams();
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.get(`/auth/verify-email/${token}`)
      .then(r => { setStatus('success'); setMessage(r.data.message); })
      .catch(e => { setStatus('error');   setMessage(e.response?.data?.message || 'Verification failed.'); });
  }, [token]);

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        {status === 'loading' && (
          <p className="text-warm/60">Verifying your email…</p>
        )}
        {status === 'success' && (
          <>
            <div className="w-16 h-16 rounded-full bg-gold/10 flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="font-serif text-3xl font-light text-cream mb-3">Email Verified</h1>
            <p className="text-warm/60 mb-8">{message}</p>
            <Link to="/login" className="btn-gold px-8 py-3">Sign In</Link>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="w-16 h-16 rounded-full bg-rust/10 flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-rust" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h1 className="font-serif text-3xl font-light text-cream mb-3">Verification Failed</h1>
            <p className="text-warm/60 mb-8">{message}</p>
            <Link to="/login" className="btn-outline px-8 py-3">Back to Login</Link>
          </>
        )}
      </div>
    </div>
  );
}
