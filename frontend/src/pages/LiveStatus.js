import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from '../components/Navbar';
import { api } from '../api';
import { MapPin, Bus, Clock, Search, RefreshCw, Zap, Navigation } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { io } from 'socket.io-client';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const busIcon = new L.DivIcon({
  html: `<div style="background:#4F46E5;width:32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(79,70,229,0.3);border:2px solid #fff"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M16 6v6"/><path d="M2 12h20"/><path d="M18 18H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg></div>`,
  className: '',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

function FlyToMarker({ buses }) {
  const map = useMap();
  useEffect(() => {
    if (buses.length > 0) {
      const bounds = L.latLngBounds(buses.map(b => [b.lat, b.lng]));
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [buses, map]);
  return null;
}

export default function LiveStatus() {
  const [busStatuses, setBusStatuses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const socketRef = useRef(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        let data = await api.getBusStatus();
        if (!data || data.length === 0) {
          await api.seedDemoBuses();
          data = await api.getBusStatus();
        }
        setBusStatuses(data || []);
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    loadData();

    const backendUrl = process.env.REACT_APP_BACKEND_URL;
    socketRef.current = io(backendUrl, { path: '/api/socket.io', transports: ['websocket', 'polling'] });
    socketRef.current.on('live_location', (data) => {
      setBusStatuses(prev => {
        const idx = prev.findIndex(b => b.bus_id === data.bus_id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = data;
          return updated;
        }
        return [...prev, data];
      });
    });
    return () => { socketRef.current?.disconnect(); };
  }, []);

  const refresh = async () => {
    setLoading(true);
    const data = await api.getBusStatus();
    setBusStatuses(data || []);
    setLoading(false);
  };

  const filtered = busStatuses.filter(b => !search || (b.bus_id || '').toLowerCase().includes(search.toLowerCase()) || (b.route || '').toLowerCase().includes(search.toLowerCase()));

  const statusBadge = (s) => {
    const m = { on_time: { bg: '#ECFDF5', c: '#10B981' }, delayed: { bg: '#FEF2F2', c: '#EF4444' } };
    const { bg, c } = m[s] || m.on_time;
    return <span style={{ padding: '4px 10px', borderRadius: 9999, fontSize: 11, fontWeight: 700, background: bg, color: c, textTransform: 'uppercase' }}>{s?.replace('_', ' ') || 'On Time'}</span>;
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontFamily: 'Outfit', fontSize: 28, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}><Navigation size={28} color="var(--primary)" /> Live Bus Tracking</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>{filtered.length} buses active</p>
          </div>
          <button data-testid="refresh-btn" onClick={refresh} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 20px', borderRadius: 12, background: 'var(--primary)', color: '#fff', fontWeight: 600, fontSize: 14, border: 'none' }}>
            <RefreshCw size={16} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }} className="live-grid">
          <div data-testid="live-map" style={{ borderRadius: 20, overflow: 'hidden', height: 520, boxShadow: 'var(--shadow-soft)', border: '1px solid var(--border-light)' }}>
            <MapContainer center={[22.5726, 88.3639]} zoom={12} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/">OSM</a>' />
              {filtered.map(b => (
                <Marker key={b.bus_id} position={[b.lat, b.lng]} icon={busIcon}>
                  <Popup>
                    <div style={{ fontFamily: 'Manrope', fontSize: 13 }}>
                      <strong>{b.bus_id}</strong><br />
                      {b.route && <span>Route: {b.route}<br /></span>}
                      Speed: {b.speed || 0} km/h<br />
                      Status: {b.status || 'on_time'}
                    </div>
                  </Popup>
                </Marker>
              ))}
              <FlyToMarker buses={filtered} />
            </MapContainer>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input data-testid="live-search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search bus..." style={{ width: '100%', height: 48, borderRadius: 12, border: '1px solid var(--border)', padding: '0 16px 0 40px', fontSize: 15, background: '#fff' }} />
            </div>
            <div style={{ flex: 1, overflowY: 'auto', maxHeight: 460, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filtered.length === 0 ? <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>No buses found</p> : filtered.map(b => (
                <div data-testid={`live-bus-${b.bus_id}`} key={b.bus_id} style={{ background: '#fff', borderRadius: 14, padding: 16, boxShadow: 'var(--shadow-soft)', border: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}><Bus size={16} color="var(--primary)" /> {b.bus_id}</div>
                    {statusBadge(b.status)}
                  </div>
                  {b.route && <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={13} /> {b.route}</div>}
                  <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Zap size={12} /> {b.speed || 0} km/h</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={12} /> {b.updated_at ? new Date(b.updated_at).toLocaleTimeString() : '?'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <style>{`
          @media(max-width:900px){.live-grid{grid-template-columns:1fr !important}}
          @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}} .spin{animation:spin 1s linear infinite}
        `}</style>
      </div>
    </div>
  );
}
