import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Profile() {
  const { user, persist } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm]         = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [avatarFile, setAvatar] = useState(null);
  const [preview, setPreview]   = useState(user?.avatar || null);
  const [saving, setSaving]     = useState(false);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatar(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { showToast('Name is required', 'error'); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name',  form.name.trim());
      fd.append('phone', form.phone.trim());
      if (avatarFile) fd.append('avatar', avatarFile);

      const { data } = await api.put('/auth/profile', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Preserve tokens — only update mutable profile fields
      const stored = JSON.parse(localStorage.getItem('nhUser') || '{}');
      persist({ ...stored, name: data.name, phone: data.phone, avatar: data.avatar });
      showToast('Profile updated!');
      navigate(-1);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-ink text-cream">
      <div className="pt-28 pb-10 px-8 md:px-14 border-b border-[rgba(201,169,110,0.12)]">
        <p className="section-label">Account</p>
        <h1 className="section-title">Edit Profile</h1>
      </div>

      <div className="max-w-xl mx-auto px-8 md:px-14 py-10">
        <form onSubmit={handleSubmit} className="space-y-8">

          {/* Avatar */}
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-full overflow-hidden bg-[#2a2a26] shrink-0 border border-[rgba(201,169,110,0.2)]">
              {preview
                ? <img src={preview} alt="Avatar" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-gold font-serif text-2xl">
                    {user?.name?.[0] || '?'}
                  </div>
              }
            </div>
            <div>
              <label className="btn-outline text-[0.72rem] px-4 py-2 cursor-pointer">
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                Change Photo
              </label>
              <p className="text-warm/30 text-xs mt-2">JPG, PNG up to 10 MB</p>
            </div>
          </div>

          {/* Email (read-only) */}
          <div>
            <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Email Address</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full bg-transparent border border-[rgba(201,169,110,0.1)] text-warm/35 text-sm px-3 py-2.5 mt-1 cursor-not-allowed"
            />
            <p className="text-warm/25 text-xs mt-1">Email cannot be changed</p>
          </div>

          {/* Name */}
          <div>
            <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Full Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              required
              className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none focus:border-gold transition-colors mt-1"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Phone Number</label>
            <input
              type="tel"
              value={form.phone}
              onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              placeholder="+358 40 000 0000"
              className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none focus:border-gold transition-colors mt-1"
            />
          </div>

          <div className="flex gap-4 pt-4 border-t border-[rgba(201,169,110,0.12)]">
            <button type="submit" disabled={saving} className="btn-gold px-10 py-3 disabled:opacity-50">
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
            <button type="button" onClick={() => navigate(-1)} className="btn-outline px-8 py-3">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
