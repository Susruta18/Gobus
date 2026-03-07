import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ArrowLeft, ShieldCheck, CheckCircle, XCircle, Bus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ConductorVerify() {
  const navigate = useNavigate();
  const [otp, setOtp] = useState(['', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleInput = (i, val) => {
    if (val.length > 1) return;
    const next = [...otp];
    next[i] = val;
    setOtp(next);
    if (val && i < 3) document.getElementById(`otp-${i + 1}`)?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) document.getElementById(`otp-${i - 1}`)?.focus();
  };

  const verify = async () => {
    const code = otp.join('');
    if (code.length !== 4) return;
    setLoading(true); setResult(null);
    try {
      const res = await api.conductorVerifyOTP({ otp: code });
      setResult({ success: true, message: res.message });
    } catch (err) {
      setResult({ success: false, message: err.message });
    } finally { setLoading(false); }
  };

  const reset = () => { setOtp(['', '', '', '']); setResult(null); document.getElementById('otp-0')?.focus(); };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #18181B 0%, #27272A 100%)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ height: 68, display: 'flex', alignItems: 'center', padding: '0 24px', borderBottom: '1px solid #333' }}>
        <button data-testid="back-btn" onClick={() => navigate('/conductor/dashboard')} style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#A1A1AA', background: 'none', border: 'none', fontWeight: 500 }}>
          <ArrowLeft size={18} /> <Bus size={18} color="#FACC15" /> <span style={{ fontFamily: 'Outfit', fontWeight: 700, color: '#fff' }}>Back to Dashboard</span>
        </button>
      </header>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ background: '#27272A', borderRadius: 24, padding: 36, width: '100%', maxWidth: 420, border: '1px solid #3F3F46', textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: '#10B98120', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            <ShieldCheck size={32} color="#10B981" />
          </div>
          <h2 style={{ fontFamily: 'Outfit', fontSize: 26, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Verify Passenger</h2>
          <p style={{ color: '#A1A1AA', fontSize: 15, marginBottom: 28 }}>Enter the 4-digit OTP shown by the passenger</p>
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div key="result" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} style={{ marginBottom: 24 }}>
                <div data-testid="verify-result" style={{ background: result.success ? '#10B98120' : '#EF444420', borderRadius: 16, padding: 24, marginBottom: 20 }}>
                  {result.success ? <CheckCircle size={48} color="#10B981" /> : <XCircle size={48} color="#EF4444" />}
                  <p style={{ color: result.success ? '#10B981' : '#EF4444', fontSize: 16, fontWeight: 600, marginTop: 12 }}>{result.message}</p>
                </div>
                <button data-testid="verify-again-btn" onClick={reset} style={{ width: '100%', height: 48, borderRadius: 12, background: '#3F3F46', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none' }}>
                  Verify Another
                </button>
              </motion.div>
            ) : (
              <motion.div key="input" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginBottom: 28 }}>
                  {otp.map((d, i) => (
                    <input data-testid={`otp-input-${i}`} key={i} id={`otp-${i}`} type="text" maxLength="1" value={d} onChange={e => handleInput(i, e.target.value)} onKeyDown={e => handleKeyDown(i, e)} style={{ width: 64, height: 72, borderRadius: 14, border: `2px solid ${d ? '#10B981' : '#3F3F46'}`, background: d ? '#10B98110' : '#18181B', color: '#fff', fontSize: 28, fontWeight: 700, textAlign: 'center', fontFamily: 'Outfit', transition: 'border-color 0.2s' }} />
                  ))}
                </div>
                <button data-testid="verify-btn" onClick={verify} disabled={loading || otp.join('').length !== 4} style={{ width: '100%', height: 48, borderRadius: 12, background: '#10B981', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', opacity: loading || otp.join('').length !== 4 ? 0.5 : 1 }}>
                  {loading ? 'Verifying...' : 'Verify OTP'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
