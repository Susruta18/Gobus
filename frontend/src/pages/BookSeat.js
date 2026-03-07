import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { api } from '../api';
import { Bus, Search, ArrowLeft, Check, Lock } from 'lucide-react';
import { motion } from 'framer-motion';

export default function BookSeat() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [buses, setBuses] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBus, setSelectedBus] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [bookedSeats] = useState(() => Array.from({ length: 5 }, () => Math.floor(Math.random() * 20) + 1));

  useEffect(() => {
    const from = params.get('from') || '';
    const to = params.get('to') || '';
    const type = params.get('bus_type') || '';
    const q = from && to ? `${from} ${to}` : '';
    setSearchQuery(q);
    api.getBuses(q, type).then(setBuses).catch(console.error);
  }, [params]);

  const filteredBuses = buses.filter(b => {
    const q = searchQuery.toLowerCase();
    return !q || (b.route_name || '').toLowerCase().includes(q) || (b.source || '').toLowerCase().includes(q) || (b.destination || '').toLowerCase().includes(q) || (b.type || '').toLowerCase().includes(q);
  });

  const toggleSeat = (num) => {
    if (bookedSeats.includes(num)) return;
    setSelectedSeats(s => s.includes(num) ? s.filter(x => x !== num) : [...s, num]);
  };

  const confirmBooking = () => {
    if (!selectedBus || selectedSeats.length === 0) return;
    const p = new URLSearchParams({
      bus_id: selectedBus.id,
      seats: selectedSeats.map(s => `S${s}`).join(','),
      journey_date: new Date().toISOString().split('T')[0],
      source: selectedBus.source || '',
      destination: selectedBus.destination || '',
      route_name: selectedBus.route_name || '',
      bus_type: selectedBus.type || '',
      price: selectedBus.price || 0
    });
    navigate(`/passenger-details?${p.toString()}`);
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '24px 20px' }}>
        <button data-testid="back-btn" onClick={() => navigate('/home')} style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 14, marginBottom: 20, background: 'none', border: 'none', fontWeight: 500 }}>
          <ArrowLeft size={16} /> Back to Home
        </button>
        <section data-testid="book-section" style={{ background: '#fff', borderRadius: 20, padding: '28px', boxShadow: 'var(--shadow-soft)', marginBottom: 24 }}>
          <h2 style={{ fontFamily: 'Outfit', fontSize: 26, fontWeight: 700, marginBottom: 16 }}>Book Your Ticket</h2>
          <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input data-testid="bus-search" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search by bus, route..." style={{ width: '100%', height: 48, borderRadius: 12, border: '1px solid var(--border)', padding: '0 16px 0 40px', fontSize: 15, background: 'var(--bg-subtle)' }} />
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'linear-gradient(135deg, var(--primary), #7C3AED)', color: '#fff' }}>
                  {['Bus', 'Route', 'Departure', 'Arrival', 'Price'].map(h => (
                    <th key={h} style={{ padding: '14px 12px', fontSize: 13, fontWeight: 600, textAlign: 'left' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredBuses.map((bus, i) => (
                  <tr data-testid={`bus-row-${i}`} key={bus.id} onClick={() => { setSelectedBus(bus); setSelectedSeats([]); }} style={{ cursor: 'pointer', background: selectedBus?.id === bus.id ? 'var(--primary-light)' : i % 2 ? 'var(--bg-subtle)' : '#fff', borderLeft: selectedBus?.id === bus.id ? '3px solid var(--primary)' : '3px solid transparent', transition: 'background 0.2s' }}>
                    <td style={{ padding: '14px 12px' }}><div style={{ fontWeight: 600, fontSize: 14 }}>{bus.bus_id}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{bus.type}</div></td>
                    <td style={{ padding: '14px 12px', fontSize: 14 }}>{bus.route_name}</td>
                    <td style={{ padding: '14px 12px', fontSize: 14 }}>{bus.departure_time}</td>
                    <td style={{ padding: '14px 12px', fontSize: 14 }}>{bus.arrival_time}</td>
                    <td style={{ padding: '14px 12px', fontSize: 14, fontWeight: 700, color: 'var(--primary)' }}>&#8377;{bus.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {selectedBus && (
          <motion.section data-testid="seat-selection" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ background: '#fff', borderRadius: 20, padding: 28, boxShadow: 'var(--shadow-soft)' }}>
            <h3 style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Select Your Seats</h3>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 16 }}>{selectedBus.route_name} ({selectedBus.departure_time} - {selectedBus.arrival_time})</p>
            <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginBottom: 20, flexWrap: 'wrap' }}>
              {[{ c: '#fff', b: '2px solid #D4D4D8', l: 'Available' }, { c: 'var(--primary)', b: 'none', l: 'Selected' }, { c: '#F4F4F5', b: 'none', l: 'Booked' }].map(({ c, b, l }) => (
                <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-muted)' }}>
                  <div style={{ width: 20, height: 20, borderRadius: 6, background: c, border: b }} /> {l}
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}><Bus size={16} style={{ verticalAlign: 'middle' }} /> Driver</div>
            <div style={{ maxWidth: 280, margin: '0 auto' }}>
              {Array.from({ length: 5 }).map((_, row) => (
                <div key={row} style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 8 }}>
                  {[row * 4 + 1, row * 4 + 2].map(num => (
                    <button data-testid={`seat-${num}`} key={num} onClick={() => toggleSeat(num)} style={{ width: 50, height: 50, borderRadius: 10, fontWeight: 700, fontSize: 13, border: bookedSeats.includes(num) ? 'none' : selectedSeats.includes(num) ? 'none' : '2px solid #D4D4D8', background: bookedSeats.includes(num) ? '#F4F4F5' : selectedSeats.includes(num) ? 'var(--primary)' : '#fff', color: bookedSeats.includes(num) ? '#A1A1AA' : selectedSeats.includes(num) ? '#fff' : 'var(--text)', cursor: bookedSeats.includes(num) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s, transform 0.1s', position: 'relative' }}>
                      {bookedSeats.includes(num) ? <Lock size={14} /> : selectedSeats.includes(num) ? <Check size={16} /> : `S${num}`}
                    </button>
                  ))}
                  <div style={{ width: 24 }} />
                  {[row * 4 + 3, row * 4 + 4].map(num => (
                    <button data-testid={`seat-${num}`} key={num} onClick={() => toggleSeat(num)} style={{ width: 50, height: 50, borderRadius: 10, fontWeight: 700, fontSize: 13, border: bookedSeats.includes(num) ? 'none' : selectedSeats.includes(num) ? 'none' : '2px solid #D4D4D8', background: bookedSeats.includes(num) ? '#F4F4F5' : selectedSeats.includes(num) ? 'var(--primary)' : '#fff', color: bookedSeats.includes(num) ? '#A1A1AA' : selectedSeats.includes(num) ? '#fff' : 'var(--text)', cursor: bookedSeats.includes(num) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s', position: 'relative' }}>
                      {bookedSeats.includes(num) ? <Lock size={14} /> : selectedSeats.includes(num) ? <Check size={16} /> : `S${num}`}
                    </button>
                  ))}
                </div>
              ))}
            </div>
            {selectedSeats.length > 0 && (
              <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ fontSize: 14 }}>Selected: <strong>{selectedSeats.map(s => `S${s}`).join(', ')}</strong> ({selectedSeats.length} seats) &bull; Total: <strong style={{ color: 'var(--primary)' }}>&#8377;{selectedSeats.length * (selectedBus.price || 0)}</strong></div>
                <button data-testid="confirm-booking-btn" onClick={confirmBooking} style={{ padding: '12px 32px', borderRadius: 12, background: 'var(--primary)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', transition: 'background 0.2s' }}>
                  Confirm Booking
                </button>
              </div>
            )}
          </motion.section>
        )}
      </div>
    </div>
  );
}
