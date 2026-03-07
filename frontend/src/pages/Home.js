import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { api } from '../api';
import { Search, ArrowRightLeft, Bus, MapPin, Clock, ChevronDown, ChevronUp, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Home() {
  const navigate = useNavigate();
  const [buses, setBuses] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [category, setCategory] = useState('All');
  const [faqOpen, setFaqOpen] = useState(null);

  useEffect(() => { api.getBuses().then(setBuses).catch(console.error); }, []);

  const swap = () => { const t = from; setFrom(to); setTo(t); };
  const search = () => { navigate(`/book?from=${from}&to=${to}&type=${category}`); };

  const faqs = [
    { q: 'How do I book a bus ticket?', a: 'Select your route, choose your preferred bus, pick your seat, and complete the payment. You will receive an OTP for verification.' },
    { q: 'What is OTP verification?', a: 'After payment, you get a 4-digit OTP. Show this to the conductor when boarding. This ensures secure, ticketless travel.' },
    { q: 'Can I track my bus in real-time?', a: 'Yes! Go to Live Status to see buses on the map. Conductors share their live location so you know exactly when your bus arrives.' },
    { q: 'What payment methods are accepted?', a: 'We currently support mock payment for demo purposes. Real payment integration with UPI, cards, and wallets is coming soon.' },
  ];

  const categories = ['All', 'Express', 'AC Bus', 'Volvo AC', 'Local'];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ maxWidth: 1200, margin: '0 auto', padding: '0 20px' }}>
        {/* Hero Search */}
        <section data-testid="search-section" style={{ background: '#fff', borderRadius: 20, padding: '32px 28px', margin: '24px 0', boxShadow: 'var(--shadow-soft)' }}>
          <h2 style={{ fontFamily: 'Outfit', fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Find Your Bus</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: 15 }}>Search Express, Local, or AC buses across Kolkata</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
            {categories.map(c => (
              <button data-testid={`cat-${c.toLowerCase().replace(' ', '-')}`} key={c} onClick={() => setCategory(c)} style={{ padding: '8px 20px', borderRadius: 9999, fontWeight: 600, fontSize: 13, background: category === c ? 'var(--primary)' : 'var(--bg-subtle)', color: category === c ? '#fff' : 'var(--text-muted)', border: 'none', transition: 'background 0.2s, color 0.2s' }}>
                {c}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 180, position: 'relative' }}>
              <MapPin size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input data-testid="search-from" value={from} onChange={e => setFrom(e.target.value)} placeholder="From" style={{ width: '100%', height: 48, borderRadius: 12, border: '1px solid var(--border)', padding: '0 16px 0 40px', fontSize: 15, background: 'var(--bg-subtle)' }} />
            </div>
            <button data-testid="swap-btn" onClick={swap} style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--primary-light)', color: 'var(--primary)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <ArrowRightLeft size={18} />
            </button>
            <div style={{ flex: 1, minWidth: 180, position: 'relative' }}>
              <MapPin size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input data-testid="search-to" value={to} onChange={e => setTo(e.target.value)} placeholder="To" style={{ width: '100%', height: 48, borderRadius: 12, border: '1px solid var(--border)', padding: '0 16px 0 40px', fontSize: 15, background: 'var(--bg-subtle)' }} />
            </div>
            <button data-testid="search-btn" onClick={search} style={{ height: 48, padding: '0 28px', borderRadius: 12, background: 'var(--primary)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, transition: 'background 0.2s' }}>
              <Search size={18} /> Search
            </button>
          </div>
        </section>

        {/* Popular Routes */}
        <section data-testid="routes-section" style={{ marginBottom: 32 }}>
          <h2 style={{ fontFamily: 'Outfit', fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Popular Bus Routes</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: 15 }}>Book your tickets on our most popular routes</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {buses.map((bus, i) => (
              <motion.div data-testid={`bus-card-${i}`} key={bus.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} onClick={() => navigate(`/book?bus_id=${bus.id}`)} style={{ background: '#fff', borderRadius: 16, padding: 20, cursor: 'pointer', border: '1px solid var(--border-light)', transition: 'transform 0.2s, box-shadow 0.2s', boxShadow: 'var(--shadow-soft)' }} onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = 'var(--shadow-float)'; }} onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'var(--shadow-soft)'; }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <div style={{ background: 'var(--primary-light)', borderRadius: 10, padding: 8, display: 'flex' }}><Bus size={20} color="var(--primary)" /></div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{bus.route_name}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{bus.type}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)' }}><Clock size={14} /> {bus.departure_time} - {bus.arrival_time}</div>
                  <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--primary)' }}>&#8377;{bus.price}</div>
                </div>
                <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: 'var(--success)', fontWeight: 600 }}>{bus.seats_available} seats available</span>
                  <span style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}><Zap size={14} /> Book Now</span>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section data-testid="faq-section" style={{ background: '#fff', borderRadius: 20, padding: '32px 28px', marginBottom: 32, boxShadow: 'var(--shadow-soft)' }}>
          <h2 style={{ fontFamily: 'Outfit', fontSize: 24, fontWeight: 700, marginBottom: 20 }}>Frequently Asked Questions</h2>
          {faqs.map((faq, i) => (
            <div key={i} style={{ borderBottom: i < faqs.length - 1 ? '1px solid var(--border-light)' : 'none' }}>
              <button data-testid={`faq-${i}`} onClick={() => setFaqOpen(faqOpen === i ? null : i)} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', background: 'none', border: 'none', fontWeight: 600, fontSize: 15, color: 'var(--text)', textAlign: 'left' }}>
                {faq.q} {faqOpen === i ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>
              {faqOpen === i && <p style={{ padding: '0 0 16px', color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.6 }}>{faq.a}</p>}
            </div>
          ))}
        </section>

        {/* Footer */}
        <footer style={{ background: 'var(--text)', color: '#fff', borderRadius: '20px 20px 0 0', padding: '40px 28px 24px', marginTop: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 32, marginBottom: 24 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}><Bus size={20} color="var(--secondary)" /><span style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 18 }}>GoBus</span></div>
              <p style={{ fontSize: 14, color: '#A1A1AA', lineHeight: 1.6 }}>Your trusted partner for comfortable bus travel across Kolkata.</p>
            </div>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: '#FACC15' }}>Quick Links</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, color: '#A1A1AA' }}>
                <span onClick={() => navigate('/home')} style={{ cursor: 'pointer' }}>Home</span>
                <span onClick={() => navigate('/book')} style={{ cursor: 'pointer' }}>Book Ticket</span>
                <span onClick={() => navigate('/tickets')} style={{ cursor: 'pointer' }}>My Tickets</span>
                <span onClick={() => navigate('/live-status')} style={{ cursor: 'pointer' }}>Live Status</span>
              </div>
            </div>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: '#FACC15' }}>Contact</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, color: '#A1A1AA' }}>
                <span>+91 8927710029</span>
                <span>support@gobus.com</span>
                <span>Barasat, Kolkata</span>
              </div>
            </div>
          </div>
          <div style={{ borderTop: '1px solid #333', paddingTop: 16, textAlign: 'center', fontSize: 13, color: '#71717A' }}>
            &copy; 2025 GoBus - All Rights Reserved
          </div>
        </footer>
      </motion.div>
    </div>
  );
}
