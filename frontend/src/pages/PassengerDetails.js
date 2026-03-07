import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { api } from '../api';
import { ArrowLeft, User, Phone, Mail, MapPin, Calendar } from 'lucide-react';

export default function PassengerDetails() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ first_name: '', last_name: '', phone: '', email: '', source: '', destination: '', seats: '', journey_date: '', bus_id: '' });

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('gobus_user') || '{}');
    setForm(f => ({
      ...f,
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      phone: user.phone || '',
      email: user.email || '',
      source: params.get('source') || '',
      destination: params.get('destination') || '',
      seats: params.get('seats') || '',
      journey_date: params.get('journey_date') || new Date().toISOString().split('T')[0],
      bus_id: params.get('bus_id') || '',
    }));
  }, [params]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.createBooking(form);
      const bookingData = { ...form, booking_id: res.booking_id, route_name: params.get('route_name') || '', bus_type: params.get('bus_type') || '', price: params.get('price') || 0 };
      navigate('/payment', { state: bookingData });
    } catch (err) {
      alert(err.message);
    } finally { setLoading(false); }
  };

  const inputStyle = { width: '100%', height: 48, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-subtle)', padding: '0 16px 0 44px', fontSize: 15 };
  const iconStyle = { position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ maxWidth: 640, margin: '0 auto', padding: '24px 20px' }}>
        <button data-testid="back-btn" onClick={() => navigate(-1)} style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 14, marginBottom: 20, background: 'none', border: 'none', fontWeight: 500 }}>
          <ArrowLeft size={16} /> Back
        </button>
        <div data-testid="passenger-form" style={{ background: '#fff', borderRadius: 20, padding: 28, boxShadow: 'var(--shadow-soft)' }}>
          <h2 style={{ fontFamily: 'Outfit', fontSize: 26, fontWeight: 700, marginBottom: 8 }}>Passenger Details</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontSize: 15 }}>Confirm your details before proceeding to payment</p>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div style={{ position: 'relative' }}><User size={18} style={iconStyle} /><input data-testid="input-firstname" name="first_name" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} placeholder="First name" style={inputStyle} required /></div>
              <div style={{ position: 'relative' }}><User size={18} style={iconStyle} /><input data-testid="input-lastname" name="last_name" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} placeholder="Last name" style={inputStyle} /></div>
            </div>
            <div style={{ position: 'relative', marginBottom: 12 }}><Phone size={18} style={iconStyle} /><input data-testid="input-phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="Phone" style={inputStyle} required /></div>
            <div style={{ position: 'relative', marginBottom: 12 }}><Mail size={18} style={iconStyle} /><input data-testid="input-email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="Email" style={inputStyle} required /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div style={{ position: 'relative' }}><MapPin size={18} style={iconStyle} /><input data-testid="input-source" value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} placeholder="From" style={inputStyle} required /></div>
              <div style={{ position: 'relative' }}><MapPin size={18} style={iconStyle} /><input data-testid="input-dest" value={form.destination} onChange={e => setForm(f => ({ ...f, destination: e.target.value }))} placeholder="To" style={inputStyle} required /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
              <input data-testid="input-seats" value={form.seats} onChange={e => setForm(f => ({ ...f, seats: e.target.value }))} placeholder="Seats" style={{ ...inputStyle, paddingLeft: 16 }} readOnly />
              <div style={{ position: 'relative' }}><Calendar size={18} style={iconStyle} /><input data-testid="input-date" type="date" value={form.journey_date} onChange={e => setForm(f => ({ ...f, journey_date: e.target.value }))} style={inputStyle} required /></div>
            </div>
            <button data-testid="continue-payment-btn" type="submit" disabled={loading} style={{ width: '100%', height: 48, borderRadius: 12, background: 'var(--primary)', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Processing...' : 'Continue to Payment'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
