import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Bus, User, Lock, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ConductorLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await api.conductorLogin(form);
      localStorage.setItem('conductor_token', res.token);
      localStorage.setItem('conductor_data', JSON.stringify(res.conductor));
      navigate('/conductor/dashboard');
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #18181B 0%, #27272A 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ background: '#fff', borderRadius: 24, padding: 36, width: '100%', maxWidth: 420, boxShadow: '0 30px 80px rgba(0,0,0,0.2)' }}>
        <button data-testid="back-btn" onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 14, marginBottom: 24, background: 'none', border: 'none', fontWeight: 500 }}>
          <ArrowLeft size={16} /> Back to Home
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
          <div style={{ background: '#18181B', borderRadius: 14, padding: 10, display: 'flex' }}><Bus size={24} color="#FACC15" /></div>
          <div><div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 22 }}>Conductor Portal</div><div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sign in to manage rides</div></div>
        </div>
        {error && <div style={{ background: 'var(--destructive-bg)', color: 'var(--destructive)', padding: '10px 16px', borderRadius: 10, fontSize: 14, marginBottom: 16, fontWeight: 500 }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <User size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#71717A' }} />
            <input data-testid="conductor-username" name="username" value={form.username} onChange={e => { setForm(f => ({ ...f, username: e.target.value })); setError(''); }} placeholder="Conductor ID (e.g. COND101)" style={{ width: '100%', height: 48, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-subtle)', padding: '0 16px 0 44px', fontSize: 15 }} required />
          </div>
          <div style={{ position: 'relative', marginBottom: 24 }}>
            <Lock size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#71717A' }} />
            <input data-testid="conductor-password" name="password" type="password" value={form.password} onChange={e => { setForm(f => ({ ...f, password: e.target.value })); setError(''); }} placeholder="Password" style={{ width: '100%', height: 48, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-subtle)', padding: '0 16px 0 44px', fontSize: 15 }} required />
          </div>
          <button data-testid="conductor-login-btn" type="submit" disabled={loading} style={{ width: '100%', height: 48, borderRadius: 12, background: '#18181B', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <div style={{ marginTop: 20, background: 'var(--bg-subtle)', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>
          <strong>Demo:</strong> Username: <code>COND101</code>, Password: <code>1234</code>
        </div>
      </motion.div>
    </div>
  );
}
