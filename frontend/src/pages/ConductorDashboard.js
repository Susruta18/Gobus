import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bus, ShieldCheck, MapPin, LogOut, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ConductorDashboard() {
  const navigate = useNavigate();
  const conductor = JSON.parse(localStorage.getItem('conductor_data') || '{}');

  const logout = () => { localStorage.removeItem('conductor_token'); localStorage.removeItem('conductor_data'); navigate('/conductor/login'); };

  const actions = [
    { icon: <ShieldCheck size={28} />, title: 'Verify OTP', sub: 'Verify passenger boarding tickets', path: '/conductor/verify', color: '#10B981' },
    { icon: <MapPin size={28} />, title: 'Share Live Location', sub: 'Broadcast your bus location to passengers', path: '/conductor/live', color: '#4F46E5' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #18181B 0%, #27272A 100%)' }}>
      <header style={{ height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: '1px solid #333' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ background: '#27272A', borderRadius: 10, padding: 6, display: 'flex', border: '1px solid #3F3F46' }}><Bus size={20} color="#FACC15" /></div>
          <span style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 18, color: '#fff' }}>Conductor Portal</span>
        </div>
        <button data-testid="conductor-logout" onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#A1A1AA', background: 'none', border: 'none', fontSize: 14, fontWeight: 500 }}>
          <LogOut size={18} /> Logout
        </button>
      </header>
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '40px 20px' }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} data-testid="conductor-profile" style={{ background: 'linear-gradient(135deg, #FACC15, #F59E0B)', borderRadius: 20, padding: '28px 24px', marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Bus size={28} color="#18181B" /></div>
            <div>
              <h2 style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 700, color: '#18181B' }}>{conductor.name || conductor.username || 'Conductor'}</h2>
              <p style={{ fontSize: 14, color: '#52525B' }}>Bus: {conductor.assigned_bus || 'N/A'} &bull; ID: {conductor.username || 'N/A'}</p>
            </div>
          </div>
        </motion.div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {actions.map((a, i) => (
            <motion.button data-testid={`conductor-action-${i}`} key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} onClick={() => navigate(a.path)} style={{ display: 'flex', alignItems: 'center', gap: 16, background: '#27272A', borderRadius: 18, padding: '24px 20px', border: '1px solid #3F3F46', cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'transform 0.2s, border-color 0.2s' }} onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = a.color; }} onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = '#3F3F46'; }}>
              <div style={{ width: 56, height: 56, borderRadius: 14, background: `${a.color}20`, color: a.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{a.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 18, color: '#fff', fontFamily: 'Outfit' }}>{a.title}</div>
                <div style={{ fontSize: 14, color: '#A1A1AA', marginTop: 2 }}>{a.sub}</div>
              </div>
              <ChevronRight size={20} color="#71717A" />
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}
