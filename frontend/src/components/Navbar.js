import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Bus, Home as HomeIcon, MapPin, Ticket, User, LogOut, Menu, X } from 'lucide-react';

export function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const user = JSON.parse(localStorage.getItem('gobus_user') || '{}');
  const initial = (user.first_name || user.email || 'U')[0].toUpperCase();

  const links = [
    { path: '/home', label: 'Home', icon: <HomeIcon size={18} /> },
    { path: '/live-status', label: 'Live Status', icon: <MapPin size={18} /> },
    { path: '/tickets', label: 'Tickets', icon: <Ticket size={18} /> },
    { path: '/profile', label: 'Profile', icon: <User size={18} /> },
  ];

  const isActive = (p) => location.pathname === p;

  const logout = () => { localStorage.removeItem('gobus_token'); localStorage.removeItem('gobus_user'); navigate('/auth'); };

  return (
    <>
      <header data-testid="navbar" style={{ height: 68, background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(16px)', borderBottom: '1px solid var(--border-light)', position: 'sticky', top: 0, zIndex: 50, display: 'flex', alignItems: 'center', padding: '0 24px', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => navigate('/home')}>
          <div style={{ background: 'var(--primary)', borderRadius: 10, padding: 6, display: 'flex' }}><Bus size={20} color="#fff" /></div>
          <span style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 20 }}>GoBus</span>
        </div>
        <nav style={{ display: 'flex', gap: 4, alignItems: 'center' }} className="desktop-nav">
          {links.map(l => (
            <button data-testid={`nav-${l.label.toLowerCase().replace(' ', '-')}`} key={l.path} onClick={() => navigate(l.path)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 10, fontWeight: 500, fontSize: 14, color: isActive(l.path) ? 'var(--primary)' : 'var(--text-muted)', background: isActive(l.path) ? 'var(--primary-light)' : 'transparent', border: 'none', transition: 'background 0.2s, color 0.2s' }}>
              {l.icon} {l.label}
            </button>
          ))}
        </nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div onClick={() => navigate('/profile')} style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 15, cursor: 'pointer', fontFamily: 'Outfit' }}>{initial}</div>
          <button data-testid="logout-btn" onClick={logout} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', padding: 8 }} className="desktop-nav"><LogOut size={18} /></button>
          <button onClick={() => setMenuOpen(!menuOpen)} style={{ display: 'none', background: 'none', border: 'none', color: 'var(--text)' }} className="mobile-menu-btn">{menuOpen ? <X size={24} /> : <Menu size={24} />}</button>
        </div>
      </header>
      {menuOpen && (
        <div style={{ position: 'fixed', top: 68, left: 0, right: 0, bottom: 0, background: 'rgba(255,255,255,0.98)', backdropFilter: 'blur(20px)', zIndex: 49, padding: 24 }}>
          {links.map(l => (
            <button key={l.path} onClick={() => { navigate(l.path); setMenuOpen(false); }} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '16px 0', fontSize: 18, fontWeight: isActive(l.path) ? 700 : 500, color: isActive(l.path) ? 'var(--primary)' : 'var(--text)', borderBottom: '1px solid var(--border-light)', background: 'none', border: 'none', borderBottom: '1px solid #f0f0f0' }}>
              {l.icon} {l.label}
            </button>
          ))}
          <button onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '16px 0', fontSize: 18, fontWeight: 500, color: 'var(--destructive)', background: 'none', border: 'none', marginTop: 8 }}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      )}
      <style>{`
        @media(max-width:768px){
          .desktop-nav{display:none !important}
          .mobile-menu-btn{display:flex !important}
        }
      `}</style>
    </>
  );
}
