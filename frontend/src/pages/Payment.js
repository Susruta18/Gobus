import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { api } from '../api';
import { CreditCard, Bus, MapPin, Calendar, Armchair, ArrowLeft } from 'lucide-react';

export default function Payment() {
  const navigate = useNavigate();
  const location = useLocation();
  const booking = location.state || {};
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    if (!booking.booking_id) { alert('No booking found'); return; }
    setLoading(true);
    try {
      const res = await api.payBooking(booking.booking_id, { booking_id: booking.booking_id, payment_method: 'mock' });
      navigate('/ticket-success', { state: { otp: res.otp, booking: res.booking, ...booking } });
    } catch (err) { alert(err.message); } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '24px 20px' }}>
        <button data-testid="back-btn" onClick={() => navigate(-1)} style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 14, marginBottom: 20, background: 'none', border: 'none', fontWeight: 500 }}>
          <ArrowLeft size={16} /> Back
        </button>
        <div data-testid="payment-card" style={{ background: '#fff', borderRadius: 20, padding: 28, boxShadow: 'var(--shadow-soft)' }}>
          <h2 style={{ fontFamily: 'Outfit', fontSize: 26, fontWeight: 700, marginBottom: 24 }}>Payment Summary</h2>
          <div style={{ background: 'var(--bg-subtle)', borderRadius: 16, padding: 20, marginBottom: 24 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { icon: <Bus size={18} />, label: 'Bus', value: booking.bus_type || 'N/A' },
                { icon: <MapPin size={18} />, label: 'Route', value: `${booking.source || '?'} → ${booking.destination || '?'}` },
                { icon: <Calendar size={18} />, label: 'Date', value: booking.journey_date || 'N/A' },
                { icon: <Armchair size={18} />, label: 'Seats', value: booking.seats || 'N/A' },
              ].map(({ icon, label, value }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ color: 'var(--primary)' }}>{icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                    <div style={{ fontSize: 15, fontWeight: 500 }}>{value}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ borderTop: '1px solid var(--border)', marginTop: 16, paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 16, fontWeight: 600 }}>Total Amount</span>
              <span style={{ fontSize: 24, fontWeight: 700, color: 'var(--primary)' }}>&#8377;{booking.price || 0}</span>
            </div>
          </div>
          <div style={{ background: 'var(--warning-bg)', borderRadius: 12, padding: '12px 16px', marginBottom: 20, fontSize: 13, color: '#92400E', fontWeight: 500 }}>
            This is a demo payment. Click below to confirm and receive your OTP.
          </div>
          <button data-testid="pay-btn" onClick={handlePay} disabled={loading} style={{ width: '100%', height: 52, borderRadius: 14, background: 'var(--primary)', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: loading ? 0.7 : 1, boxShadow: '0 8px 30px rgba(79,70,229,0.2)', transition: 'opacity 0.2s' }}>
            <CreditCard size={20} /> {loading ? 'Processing...' : 'Confirm Payment'}
          </button>
        </div>
      </div>
    </div>
  );
}
