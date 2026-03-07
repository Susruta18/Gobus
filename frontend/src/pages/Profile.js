import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { api } from '../api';
import { User, Ticket, Bell, Settings, CreditCard, MapPin, ChevronRight, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ total: 0, confirmed: 0 });

  useEffect(() => {
    api.getMe().then(setUser).catch(console.error);
    api.getBookings().then(b => { setStats({ total: b.length, confirmed: b.filter(x => x.status === 'confirmed').length }); }).catch(() => {});
  }, []);

  const logout = () => { localStorage.removeItem('gobus_token'); localStorage.removeItem('gobus_user'); navigate('/auth'); };

  const cards = [
    { icon: <Settings size={22} />, title: 'Manage Profile', sub: 'Edit your personal information', path: '/manage-profile', color: '#4F46E5' },
    { icon: <Ticket size={22} />, title: 'My Tickets', sub: 'View booking history', path: '/tickets', color: '#10B981' },
    { icon: <MapPin size={22} />, title: 'Live Status', sub: 'Track buses in real-time', path: '/live-status', color: '#F59E0B' },
    { icon: <CreditCard size={22} />, title: 'Payments', sub: 'Payment history', path: '/tickets', color: '#7C3AED' },
    { icon: <Bell size={22} />, title: 'Notifications', sub: 'Alerts and updates', path: '/home', color: '#EF4444' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ maxWidth: 640, margin: '0 auto', padding: '24px 20px' }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} data-testid="profile-card" style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)', borderRadius: 20, padding: '32px 24px', color: '#fff', textAlign: 'center', marginBottom: 24, position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, opacity: 0.08, backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '25px 25px' }} />
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ width: 72, height: 72, borderRadius: 18, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 32, fontWeight: 700, fontFamily: 'Outfit', backdropFilter: 'blur(8px)' }}>
              {user ? (user.first_name || user.email || 'U')[0].toUpperCase() : 'U'}
            </div>
            <h2 style={{ fontFamily: 'Outfit', fontSize: 24, fontWeight: 700 }}>{user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email : '...'}</h2>
            <p style={{ fontSize: 14, opacity: 0.8, marginTop: 4 }}>{user?.email || ''}</p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 32, marginTop: 20 }}>
              <div><div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'Outfit' }}>{stats.total}</div><div style={{ fontSize: 12, opacity: 0.7 }}>Total Trips</div></div>
              <div><div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'Outfit' }}>{stats.confirmed}</div><div style={{ fontSize: 12, opacity: 0.7 }}>Confirmed</div></div>
            </div>
          </div>
        </motion.div>
        <div style={{ display: 'grid', gap: 10 }}>
          {cards.map((card, i) => (
            <motion.button data-testid={`profile-action-${i}`} key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} onClick={() => navigate(card.path)} style={{ display: 'flex', alignItems: 'center', gap: 14, background: '#fff', borderRadius: 14, padding: '16px 18px', width: '100%', textAlign: 'left', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-soft)', transition: 'transform 0.2s', cursor: 'pointer' }} onMouseEnter={e => e.currentTarget.style.transform = 'translateX(4px)'} onMouseLeave={e => e.currentTarget.style.transform = 'translateX(0)'}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: `${card.color}14`, color: card.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{card.icon}</div>
              <div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{card.title}</div><div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{card.sub}</div></div>
              <ChevronRight size={18} color="var(--text-muted)" />
            </motion.button>
          ))}
          <button data-testid="profile-logout" onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: 14, background: 'var(--destructive-bg)', borderRadius: 14, padding: '16px 18px', width: '100%', textAlign: 'left', border: 'none', marginTop: 8, cursor: 'pointer' }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(239,68,68,0.15)', color: 'var(--destructive)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><LogOut size={22} /></div>
            <div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 15, color: 'var(--destructive)' }}>Logout</div><div style={{ fontSize: 13, color: '#EF4444aa' }}>Sign out of your account</div></div>
          </button>
        </div>
      </div>
    </div>
  );
}
