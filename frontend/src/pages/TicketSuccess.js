import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { CheckCircle, Key, Home, Ticket, Copy } from 'lucide-react';
import { motion } from 'framer-motion';

export default function TicketSuccess() {
  const navigate = useNavigate();
  const location = useLocation();
  const data = location.state || {};
  const otp = data.otp || '----';

  const copyOTP = () => { navigator.clipboard.writeText(otp); };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '40px 20px', textAlign: 'center' }}>
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', duration: 0.6 }}>
          <div style={{ width: 80, height: 80, borderRadius: 20, background: 'var(--success-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <CheckCircle size={42} color="var(--success)" />
          </div>
        </motion.div>
        <h1 style={{ fontFamily: 'Outfit', fontSize: 32, fontWeight: 700, marginBottom: 8 }}>Booking Confirmed!</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 15, marginBottom: 32 }}>Your ticket has been booked successfully. Show this OTP to the conductor.</p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} data-testid="otp-display" style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)', borderRadius: 20, padding: '28px', color: '#fff', marginBottom: 32, position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, opacity: 0.1, backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12, fontSize: 14, opacity: 0.8 }}><Key size={16} /> Your OTP</div>
            <div style={{ fontSize: 48, fontWeight: 900, fontFamily: 'Outfit', letterSpacing: '0.15em', marginBottom: 12 }}>{otp}</div>
            <button data-testid="copy-otp-btn" onClick={copyOTP} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.2)', color: '#fff', padding: '8px 20px', borderRadius: 9999, fontWeight: 600, fontSize: 13, border: 'none', backdropFilter: 'blur(4px)' }}>
              <Copy size={14} /> Copy OTP
            </button>
          </div>
        </motion.div>
        <div style={{ background: '#fff', borderRadius: 16, padding: 20, marginBottom: 24, textAlign: 'left', boxShadow: 'var(--shadow-soft)' }}>
          <h3 style={{ fontFamily: 'Outfit', fontSize: 16, fontWeight: 700, marginBottom: 12, color: 'var(--text-muted)' }}>Booking Details</h3>
          {[
            ['Route', `${data.source || '?'} → ${data.destination || '?'}`],
            ['Seats', data.seats || 'N/A'],
            ['Date', data.journey_date || 'N/A'],
            ['Bus', data.bus_type || 'N/A'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-light)', fontSize: 14 }}>
              <span style={{ color: 'var(--text-muted)' }}>{k}</span>
              <span style={{ fontWeight: 600 }}>{v}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button data-testid="go-home-btn" onClick={() => navigate('/home')} style={{ flex: 1, height: 48, borderRadius: 12, background: 'var(--bg-subtle)', color: 'var(--text)', fontWeight: 600, fontSize: 15, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Home size={18} /> Home
          </button>
          <button data-testid="view-tickets-btn" onClick={() => navigate('/tickets')} style={{ flex: 1, height: 48, borderRadius: 12, background: 'var(--primary)', color: '#fff', fontWeight: 600, fontSize: 15, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Ticket size={18} /> My Tickets
          </button>
        </div>
      </div>
    </div>
  );
}
