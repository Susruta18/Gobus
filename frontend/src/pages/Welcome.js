import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bus, ArrowRight, MapPin, Shield } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Welcome() {
  const navigate = useNavigate();
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 50%, #4F46E5 100%)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.05, backgroundImage: 'radial-gradient(circle at 25% 25%, white 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px' }}>
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} style={{ textAlign: 'center', maxWidth: 560 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(12px)', borderRadius: 9999, padding: '10px 24px', marginBottom: 32 }}>
            <Bus size={24} color="#FACC15" />
            <span style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 20, color: '#fff', letterSpacing: '0.05em' }}>GoBus</span>
          </div>
          <h1 style={{ fontFamily: 'Outfit', fontSize: 'clamp(2.2rem, 6vw, 3.5rem)', fontWeight: 900, color: '#fff', marginBottom: 20, lineHeight: 1.1, letterSpacing: '-0.03em' }}>
            Your City Bus,<br />Now Smarter
          </h1>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.8)', marginBottom: 40, lineHeight: 1.7, maxWidth: 440, margin: '0 auto 40px' }}>
            Track buses live, book tickets with OTP verification, and never miss your ride again.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button data-testid="get-started-btn" onClick={() => navigate('/auth')} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#FACC15', color: '#18181B', padding: '16px 36px', borderRadius: 9999, fontWeight: 700, fontSize: 16, border: 'none', boxShadow: '0 8px 30px rgba(250,204,21,0.3)', transition: 'transform 0.2s' }} onMouseEnter={e => e.target.style.transform = 'scale(1.05)'} onMouseLeave={e => e.target.style.transform = 'scale(1)'}>
              Get Started <ArrowRight size={20} />
            </button>
            <button data-testid="conductor-login-btn" onClick={() => navigate('/conductor/login')} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.12)', color: '#fff', padding: '16px 28px', borderRadius: 9999, fontWeight: 600, fontSize: 16, border: '1px solid rgba(255,255,255,0.2)', backdropFilter: 'blur(8px)', transition: 'background 0.2s' }} onMouseEnter={e => e.target.style.background = 'rgba(255,255,255,0.2)'} onMouseLeave={e => e.target.style.background = 'rgba(255,255,255,0.12)'}>
              Conductor Portal
            </button>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6 }} style={{ display: 'flex', gap: 32, marginTop: 64, flexWrap: 'wrap', justifyContent: 'center' }}>
          {[{ icon: <MapPin size={22} />, label: 'Live Tracking' }, { icon: <Shield size={22} />, label: 'OTP Verified' }, { icon: <Bus size={22} />, label: '5000+ Routes' }].map((item, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'rgba(255,255,255,0.7)', fontSize: 15, fontWeight: 500 }}>
              <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 8 }}>{item.icon}</div>
              {item.label}
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
