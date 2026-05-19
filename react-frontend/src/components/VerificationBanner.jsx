import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

export default function VerificationBanner() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [sending, setSending] = useState(false);
  const [sent, setSent]       = useState(false);

  if (!user || user.emailVerified) return null;

  const resend = async () => {
    if (sending || sent) return;
    setSending(true);
    try {
      await api.post('/auth/resend-verification');
      setSent(true);
      showToast('Verification email sent! Check your inbox.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send email. Please try again.';
      showToast(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-[60] bg-amber-900/90 backdrop-blur border-b border-amber-700/50 px-4 py-2.5 flex items-center justify-center gap-4 text-sm">
      <svg className="w-4 h-4 text-amber-300 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
      <span className="text-amber-100">
        Please verify your email address to unlock all features.
      </span>
      <button
        onClick={resend}
        disabled={sending || sent}
        className="text-amber-300 underline underline-offset-2 hover:text-white transition-colors disabled:opacity-50 shrink-0 text-xs tracking-wide"
      >
        {sent ? 'Email sent ✓' : sending ? 'Sending…' : 'Resend email'}
      </button>
    </div>
  );
}
