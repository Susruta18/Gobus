import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Bus, Mail, Lock, User, Phone, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', password: '' });

  const handleChange = (e) => { setForm(f => ({ ...f, [e.target.name]: e.target.value })); setError(''); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = mode === 'login' ? await api.login({ email: form.email, password: form.password }) : await api.register(form);
      localStorage.setItem('gobus_token', res.token);
      localStorage.setItem('gobus_user', JSON.stringify(res.user));
      navigate('/home');
    } catch (err) {
      setError(err.message);
    } finally { setLoading(false); }
  };

  const inputStyle = { width: '100%', height: 48, borderRadius: 12, border: '1px solid #E4E4E7', background: '#F4F4F5', padding: '0 16px 0 44px', fontSize: 15, transition: 'border-color 0.2s, background 0.2s', fontFamily: 'Manrope' };
  const iconStyle = { position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#71717A' };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg)' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '40px 24px' }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ width: '100%', maxWidth: 420 }}>
          <button data-testid="back-to-welcome" onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 14, marginBottom: 32, background: 'none', border: 'none', fontWeight: 500 }}>
            <ArrowLeft size={16} /> Back
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
            <div style={{ background: 'var(--primary)', borderRadius: 12, padding: 8, display: 'flex' }}><Bus size={22} color="#fff" /></div>
            <span style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 22 }}>GoBus</span>
          </div>
          <div style={{ display: 'flex', background: 'var(--bg-subtle)', borderRadius: 12, padding: 4, marginBottom: 28 }}>
            {['login', 'register'].map(m => (
              <button data-testid={`${m}-tab`} key={m} onClick={() => { setMode(m); setError(''); }} style={{ flex: 1, padding: '10px 0', borderRadius: 10, fontWeight: 600, fontSize: 14, background: mode === m ? '#fff' : 'transparent', color: mode === m ? 'var(--text)' : 'var(--text-muted)', boxShadow: mode === m ? '0 2px 8px rgba(0,0,0,0.06)' : 'none', transition: 'background 0.2s', border: 'none' }}>
                {m === 'login' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.form key={mode} initial={{ opacity: 0, x: mode === 'login' ? -20 : 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: mode === 'login' ? 20 : -20 }} transition={{ duration: 0.2 }} onSubmit={handleSubmit}>
              <h2 style={{ fontFamily: 'Outfit', fontSize: 28, fontWeight: 700, marginBottom: 8 }}>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: 15, marginBottom: 28 }}>{mode === 'login' ? 'Sign in to access your dashboard' : 'Join GoBus for smart travel'}</p>
              {error && <div data-testid="auth-error" style={{ background: 'var(--destructive-bg)', color: 'var(--destructive)', padding: '10px 16px', borderRadius: 10, fontSize: 14, marginBottom: 16, fontWeight: 500 }}>{error}</div>}
              {mode === 'register' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                  <div style={{ position: 'relative' }}><User size={18} style={iconStyle} /><input data-testid="register-firstname" name="first_name" placeholder="First name" value={form.first_name} onChange={handleChange} style={inputStyle} required /></div>
                  <div style={{ position: 'relative' }}><User size={18} style={iconStyle} /><input data-testid="register-lastname" name="last_name" placeholder="Last name" value={form.last_name} onChange={handleChange} style={inputStyle} /></div>
                </div>
              )}
              <div style={{ position: 'relative', marginBottom: 12 }}><Mail size={18} style={iconStyle} /><input data-testid="auth-email" name="email" type="email" placeholder="Email address" value={form.email} onChange={handleChange} style={inputStyle} required /></div>
              {mode === 'register' && <div style={{ position: 'relative', marginBottom: 12 }}><Phone size={18} style={iconStyle} /><input data-testid="register-phone" name="phone" placeholder="Phone number" value={form.phone} onChange={handleChange} style={inputStyle} /></div>}
              <div style={{ position: 'relative', marginBottom: 24 }}>
                <Lock size={18} style={iconStyle} />
                <input data-testid="auth-password" name="password" type={showPw ? 'text' : 'password'} placeholder="Password" value={form.password} onChange={handleChange} style={{ ...inputStyle, paddingRight: 44 }} required />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#71717A' }}>{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
              <button data-testid="auth-submit" type="submit" disabled={loading} style={{ width: '100%', height: 48, borderRadius: 12, background: 'var(--primary)', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', opacity: loading ? 0.7 : 1, transition: 'opacity 0.2s' }}>
                {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
              <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--text-muted)' }}>
                {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                <button type="button" data-testid="toggle-auth-mode" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }} style={{ color: 'var(--primary)', fontWeight: 600, background: 'none', border: 'none', fontSize: 14 }}>
                  {mode === 'login' ? 'Sign Up' : 'Sign In'}
                </button>
              </p>
              {mode === 'login' && <p style={{ textAlign: 'center', marginTop: 12, fontSize: 13, color: 'var(--text-muted)' }}>Conductor? <button type="button" onClick={() => navigate('/conductor/login')} style={{ color: 'var(--primary)', background: 'none', border: 'none', fontSize: 13, fontWeight: 600 }}>Login here</button></p>}
            </motion.form>
          </AnimatePresence>
        </motion.div>
      </div>
      <div style={{ flex: 1, background: 'linear-gradient(135deg, #4F46E5, #7C3AED)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }} className="auth-cover">
        <div style={{ position: 'absolute', inset: 0, opacity: 0.08, backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
        <div style={{ textAlign: 'center', color: '#fff', zIndex: 1, padding: 40 }}>
          <Bus size={64} style={{ marginBottom: 24, opacity: 0.9 }} />
          <h2 style={{ fontFamily: 'Outfit', fontSize: 36, fontWeight: 700, marginBottom: 16 }}>Smart Transit</h2>
          <p style={{ fontSize: 16, opacity: 0.8, maxWidth: 320, lineHeight: 1.7 }}>Real-time tracking, instant booking, and OTP-verified travel at your fingertips.</p>
        </div>
        <style>{`@media(max-width:768px){.auth-cover{display:none !important}}`}</style>
      </div>
    </div>
  );
}
