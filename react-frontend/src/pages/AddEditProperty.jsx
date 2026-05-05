import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { normalizeProperty } from '../api/normalize';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

const DEFAULTS = {
  title: '', description: '', price: '',
  type: 'sale', propertyType: 'apartment',
  address: '', city: '', country: 'Finland', postalCode: '',
  bedrooms: 0, bathrooms: 0, area: 0, floor: 0, parkingSpaces: 0,
  hasSauna: false, hasBalcony: false, hasGarden: false,
  hasElevator: false, hasStorage: false, isPetFriendly: false,
};

export default function AddEditProperty() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm]         = useState(DEFAULTS);
  const [existingImages, setExistingImages] = useState([]); // URLs already on server
  const [newImages, setNewImages]           = useState([]); // new File objects
  const [previews, setPreviews]             = useState([]); // all previews
  const [errors, setErrors]     = useState({});
  const [loading, setLoading]   = useState(isEdit);
  const [saving, setSaving]     = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/listings/${id}`)
      .then(r => {
        const p = normalizeProperty(r.data);
        setForm({
          title:        p.title        || '',
          description:  p.description  || '',
          price:        p.price?.toString() || '',
          type:         p.type         || 'sale',
          propertyType: p.propertyType || 'apartment',
          address:      p.address      || '',
          city:         p.city         || '',
          country:      p.country      || 'Finland',
          postalCode:   p.postalCode   || '',
          bedrooms:     p.bedrooms     ?? 0,
          bathrooms:    p.bathrooms    ?? 0,
          area:         p.area         ?? 0,
          floor:        p.floor        ?? 0,
          parkingSpaces: p.parkingSpaces ?? 0,
          hasSauna:      p.hasSauna      ?? false,
          hasBalcony:    p.hasBalcony    ?? false,
          hasGarden:     p.hasGarden     ?? false,
          hasElevator:   p.hasElevator   ?? false,
          hasStorage:    p.hasStorage    ?? false,
          isPetFriendly: p.isPetFriendly ?? false,
        });
        setExistingImages(p.images || []);
        setPreviews(p.images || []);
      })
      .catch(() => navigate('/dashboard'))
      .finally(() => setLoading(false));
  }, [id, isEdit, navigate]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.title.trim())       e.title       = 'Required';
    if (!form.description.trim()) e.description = 'Required';
    if (!form.price || Number(form.price) <= 0) e.price = 'Must be > 0';
    if (!form.address.trim())     e.address     = 'Required';
    if (!form.city.trim())        e.city        = 'Required';
    return e;
  };

  const handleImages = (e) => {
    const files = Array.from(e.target.files);
    setNewImages(files);
    setPreviews([...existingImages, ...files.map(f => URL.createObjectURL(f))]);
  };

  const removeExistingImage = (url) => {
    const updated = existingImages.filter(u => u !== url);
    setExistingImages(updated);
    setPreviews([...updated, ...newImages.map(f => URL.createObjectURL(f))]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSaving(true);
    try {
      // Build the structured payload matching the backend Mongoose schema
      const payload = {
        title:       form.title,
        description: form.description,
        type:        form.type,
        propertyType: form.propertyType,
        price:       Number(form.price),
        location: {
          address:    form.address,
          city:       form.city,
          country:    form.country,
          postalCode: form.postalCode,
        },
        features: {
          bedrooms:     Number(form.bedrooms),
          bathrooms:    Number(form.bathrooms),
          area:         Number(form.area),
          floor:        Number(form.floor),
          parkingSpaces: Number(form.parkingSpaces),
        },
        amenities: {
          sauna:       form.hasSauna,
          balcony:     form.hasBalcony,
          garden:      form.hasGarden,
          elevator:    form.hasElevator,
          storage:     form.hasStorage,
          petFriendly: form.isPetFriendly,
        },
      };

      const fd = new FormData();
      // Send non-file fields as a JSON string (backend parseBody reads req.body.data)
      fd.append('data', JSON.stringify({ ...payload, existingImages }));
      newImages.forEach(f => fd.append('images', f));

      if (isEdit) {
        await api.put(`/listings/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        showToast('Property updated!');
      } else {
        await api.post('/listings', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        showToast('Property created!');
      }
      navigate('/dashboard');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const field = (label, key, type = 'text', placeholder = '') => (
    <div>
      <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={e => set(key, type === 'number' ? e.target.value : e.target.value)}
        onBlur={e => { if (type === 'number') set(key, e.target.value === '' ? 0 : Number(e.target.value)); }}
        onFocus={e => { if (type === 'number' && (e.target.value === '0' || e.target.value === 0)) e.target.value = ''; }}
        placeholder={placeholder}
        className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none focus:border-gold transition-colors mt-1"
      />
      {errors[key] && <p className="text-rust text-xs mt-1">{errors[key]}</p>}
    </div>
  );

  const toggle = (key, label) => (
    <label key={key} className="flex items-center gap-3 cursor-pointer">
      <div
        onClick={() => set(key, !form[key])}
        className={`w-10 h-6 relative rounded-full transition-all ${form[key] ? 'bg-gold' : 'bg-[rgba(201,169,110,0.2)]'}`}
      >
        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${form[key] ? 'left-5' : 'left-1'}`} />
      </div>
      <span className="text-warm/70 text-sm">{label}</span>
    </label>
  );

  return (
    <div className="min-h-screen bg-ink text-cream">
      <div className="pt-28 pb-10 px-8 md:px-14 border-b border-[rgba(201,169,110,0.12)]">
        <p className="section-label">Agent Dashboard</p>
        <h1 className="section-title">{isEdit ? 'Edit Property' : 'Add New Property'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto px-8 md:px-14 py-10 space-y-10">

        {/* Basic Info */}
        <div>
          <h3 className="font-serif text-xl font-light text-gold mb-5">Basic Information</h3>
          <div className="space-y-4">
            {field('Property Title *', 'title', 'text', 'e.g. Modern Apartment in Helsinki')}
            <div>
              <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Description *</label>
              <textarea
                value={form.description}
                onChange={e => set('description', e.target.value)}
                rows={5}
                className="w-full bg-transparent border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none focus:border-gold transition-colors mt-1 resize-none"
              />
              {errors.description && <p className="text-rust text-xs mt-1">{errors.description}</p>}
            </div>
            {field('Price (€) *', 'price', 'number', '350000')}
          </div>
        </div>

        {/* Type & Category */}
        <div>
          <h3 className="font-serif text-xl font-light text-gold mb-5">Classification</h3>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Listing Type</label>
              <div className="flex gap-2 mt-1">
                {[['sale','Buy'],['rent','Rent'],['new','New Build']].map(([val, label]) => (
                  <button key={val} type="button" onClick={() => set('type', val)}
                    className={`flex-1 py-2.5 text-xs tracking-widest uppercase transition-all border ${form.type===val ? 'bg-gold text-ink border-gold' : 'border-[rgba(201,169,110,0.2)] text-warm/60 hover:border-gold/40'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="form-label" style={{ color: 'rgba(232,222,206,0.5)' }}>Category</label>
              <select value={form.propertyType} onChange={e => set('propertyType', e.target.value)}
                className="w-full bg-[#141412] border border-[rgba(201,169,110,0.2)] text-cream text-sm px-3 py-2.5 outline-none mt-1">
                {['apartment','house','villa','townhouse','cottage','studio','commercial'].map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Location */}
        <div>
          <h3 className="font-serif text-xl font-light text-gold mb-5">Location</h3>
          <div className="grid grid-cols-2 gap-4">
            {field('Street Address *', 'address', 'text', 'Mannerheimintie 1')}
            {field('City *', 'city', 'text', 'Helsinki')}
            {field('Postal Code', 'postalCode', 'text', '00100')}
            {field('Country', 'country', 'text', 'Finland')}
          </div>
        </div>

        {/* Features */}
        <div>
          <h3 className="font-serif text-xl font-light text-gold mb-5">Property Features</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {field('Bedrooms', 'bedrooms', 'number')}
            {field('Bathrooms', 'bathrooms', 'number')}
            {field('Area (m²)', 'area', 'number')}
            {field('Floor', 'floor', 'number')}
            {field('Parking Spaces', 'parkingSpaces', 'number')}
          </div>
        </div>

        {/* Amenities */}
        <div>
          <h3 className="font-serif text-xl font-light text-gold mb-5">Amenities</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {toggle('hasSauna',      'Sauna')}
            {toggle('hasBalcony',    'Balcony')}
            {toggle('hasGarden',     'Garden')}
            {toggle('hasElevator',   'Elevator')}
            {toggle('hasStorage',    'Storage')}
            {toggle('isPetFriendly', 'Pet Friendly')}
          </div>
        </div>

        {/* Images */}
        <div>
          <h3 className="font-serif text-xl font-light text-gold mb-5">Images</h3>
          <label className="block border-2 border-dashed border-[rgba(201,169,110,0.25)] hover:border-gold/50 transition-colors p-8 text-center cursor-pointer">
            <input type="file" multiple accept="image/*" onChange={handleImages} className="hidden" />
            <svg className="w-8 h-8 text-gold/40 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-warm/50 text-sm">Click to upload images</p>
            <p className="text-warm/30 text-xs mt-1">PNG, JPG up to 10MB each · {isEdit ? 'Upload new to replace existing' : 'Up to 10 images'}</p>
          </label>
          {previews.length > 0 && (
            <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
              {previews.map((src, i) => {
                const isExisting = existingImages.includes(src);
                return (
                  <div key={i} className="relative w-24 h-16 shrink-0 overflow-hidden group">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    {isExisting && (
                      <button
                        type="button"
                        onClick={() => removeExistingImage(src)}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs"
                      >
                        ✕ Remove
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-4 pt-4 border-t border-[rgba(201,169,110,0.12)]">
          <button type="submit" disabled={saving} className="btn-gold px-10 py-4 disabled:opacity-50">
            {saving ? 'Saving…' : isEdit ? 'Update Property' : 'Publish Property'}
          </button>
          <button type="button" onClick={() => navigate('/dashboard')} className="btn-outline px-8 py-4">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
