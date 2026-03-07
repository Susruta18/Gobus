import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { api } from '../api';
import { ArrowLeft, User, Phone, MapPin, Save } from 'lucide-react';

export default function ManageProfile() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ first_name: '', last_name: '', phone: '', address: '', city: '', state: '' });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.getMe().then(u => {
      setForm({ first_name: u.first_name || '', last_name: u.last_name || '', phone: u.phone || '', address: u.address || '', city: u.city || '', state: u.state || '' });
    }).catch(console.error);
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const updated = await api.updateProfile(form);
      localStorage.setItem('gobus_user', JSON.stringify(updated));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) { alert(err.message); } finally { setLoading(false); }
  };

  const inputStyle = { width: '100%', height: 48, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-subtle)', padding: '0 16px 0 44px', fontSize: 15 };
  const iconStyle = { position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '24px 20px' }}>
        <button data-testid="back-btn" onClick={() => navigate('/profile')} style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 14, marginBottom: 20, background: 'none', border: 'none', fontWeight: 500 }}>
          <ArrowLeft size={16} /> Back to Profile
        </button>
        <div data-testid="manage-profile" style={{ background: '#fff', borderRadius: 20, padding: 28, boxShadow: 'var(--shadow-soft)' }}>
          <h2 style={{ fontFamily: 'Outfit', fontSize: 26, fontWeight: 700, marginBottom: 24 }}>Manage Profile</h2>
          {saved && <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: '10px 16px', borderRadius: 10, fontSize: 14, marginBottom: 16, fontWeight: 500 }}>Profile updated successfully!</div>}
          <form onSubmit={handleSave}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div style={{ position: 'relative' }}><User size={18} style={iconStyle} /><input data-testid="edit-firstname" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} placeholder="First name" style={inputStyle} /></div>
              <div style={{ position: 'relative' }}><User size={18} style={iconStyle} /><input data-testid="edit-lastname" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} placeholder="Last name" style={inputStyle} /></div>
            </div>
            <div style={{ position: 'relative', marginBottom: 12 }}><Phone size={18} style={iconStyle} /><input data-testid="edit-phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="Phone" style={inputStyle} /></div>
            <div style={{ position: 'relative', marginBottom: 12 }}><MapPin size={18} style={iconStyle} /><input data-testid="edit-address" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Address" style={inputStyle} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
              <div style={{ position: 'relative' }}><MapPin size={18} style={iconStyle} /><input data-testid="edit-city" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder="City" style={inputStyle} /></div>
              <div style={{ position: 'relative' }}><MapPin size={18} style={iconStyle} /><input data-testid="edit-state" value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} placeholder="State" style={inputStyle} /></div>
            </div>
            <button data-testid="save-profile-btn" type="submit" disabled={loading} style={{ width: '100%', height: 48, borderRadius: 12, background: 'var(--primary)', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Save size={18} /> {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
