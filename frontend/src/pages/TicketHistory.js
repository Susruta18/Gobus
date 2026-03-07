import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { api } from '../api';
import { Ticket, Bus, MapPin, Calendar, Key, CheckCircle, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

export default function TicketHistory() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.getBookings().then(b => { setBookings(b); setLoading(false); }).catch(() => setLoading(false)); }, []);

  const statusColor = (s) => {
    if (s === 'confirmed') return { bg: 'var(--success-bg)', text: 'var(--success)' };
    if (s === 'pending') return { bg: 'var(--warning-bg)', text: 'var(--warning)' };
    return { bg: 'var(--bg-subtle)', text: 'var(--text-muted)' };
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontFamily: 'Outfit', fontSize: 28, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}><Ticket size={28} color="var(--primary)" /> Ticket History</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>{bookings.length} total bookings</p>
          </div>
          <button data-testid="book-new-btn" onClick={() => navigate('/book')} style={{ padding: '10px 24px', borderRadius: 12, background: 'var(--primary)', color: '#fff', fontWeight: 600, fontSize: 14, border: 'none' }}>Book New</button>
        </div>
        {loading ? <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>Loading...</p> : bookings.length === 0 ? (
          <div data-testid="no-tickets" style={{ textAlign: 'center', padding: 60 }}>
            <Ticket size={48} color="var(--text-muted)" style={{ marginBottom: 16, opacity: 0.4 }} />
            <p style={{ color: 'var(--text-muted)', fontSize: 16 }}>No bookings yet</p>
            <button onClick={() => navigate('/book')} style={{ marginTop: 16, padding: '10px 28px', borderRadius: 12, background: 'var(--primary)', color: '#fff', fontWeight: 600, border: 'none' }}>Book Your First Ticket</button>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            {bookings.map((b, i) => {
              const sc = statusColor(b.status);
              return (
                <motion.div data-testid={`ticket-card-${i}`} key={b.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} style={{ background: '#fff', borderRadius: 16, padding: 20, boxShadow: 'var(--shadow-soft)', border: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}><Bus size={18} color="var(--primary)" /> {b.route_name || `${b.source} → ${b.destination}`}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{b.bus_type || 'Bus'}</div>
                    </div>
                    <span style={{ padding: '6px 14px', borderRadius: 9999, fontSize: 12, fontWeight: 700, background: sc.bg, color: sc.text, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{b.status}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: 14, color: 'var(--text-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={14} /> {b.source} → {b.destination}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Calendar size={14} /> {b.travel_date}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Clock size={14} /> {b.seats}</span>
                  </div>
                  {b.status === 'confirmed' && b.otp && (
                    <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, background: 'var(--primary-light)', borderRadius: 10, padding: '10px 14px' }}>
                      <Key size={16} color="var(--primary)" />
                      <span style={{ fontWeight: 700, color: 'var(--primary)', fontSize: 16, letterSpacing: '0.1em', fontFamily: 'Outfit' }}>{b.otp}</span>
                      {b.otp_verified && <CheckCircle size={16} color="var(--success)" />}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
