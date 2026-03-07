import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ArrowLeft, Bus, MapPin, Play, Square, Wifi, WifiOff, Navigation } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { io } from 'socket.io-client';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const conductorIcon = new L.DivIcon({
  html: `<div style="background:#FACC15;width:36px;height:36px;border-radius:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(250,204,21,0.3);border:2px solid #18181B"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#18181B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M16 6v6"/><path d="M2 12h20"/><path d="M18 18H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg></div>`,
  className: '',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

function MoveMap({ position }) {
  const map = useMap();
  useEffect(() => { if (position) map.setView(position, 15); }, [position, map]);
  return null;
}

export default function ConductorLive() {
  const navigate = useNavigate();
  const conductor = JSON.parse(localStorage.getItem('conductor_data') || '{}');
  const [sharing, setSharing] = useState(false);
  const [position, setPosition] = useState(null);
  const [connected, setConnected] = useState(false);
  const [updates, setUpdates] = useState(0);
  const socketRef = useRef(null);
  const intervalRef = useRef(null);
  const [route, setRoute] = useState('');
  const [nextStop, setNextStop] = useState('');
  const [status, setStatus] = useState('on_time');

  useEffect(() => {
    const backendUrl = process.env.REACT_APP_BACKEND_URL;
    socketRef.current = io(backendUrl, { path: '/api/socket.io', transports: ['websocket', 'polling'] });
    socketRef.current.on('connect', () => setConnected(true));
    socketRef.current.on('disconnect', () => setConnected(false));
    return () => { socketRef.current?.disconnect(); if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const sendLocation = useCallback(async (lat, lng) => {
    const data = {
      bus_id: conductor.assigned_bus || 'UNKNOWN',
      lat, lng,
      speed: Math.round(Math.random() * 30 + 10),
      status,
      route,
      next_stop: nextStop,
    };
    try {
      await api.updateBusStatus(data);
      if (socketRef.current?.connected) {
        socketRef.current.emit('location_update', data);
      }
      setUpdates(u => u + 1);
    } catch (err) { console.error('Failed to send location:', err); }
  }, [conductor.assigned_bus, status, route, nextStop]);

  const startSharing = () => {
    setSharing(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setPosition([latitude, longitude]);
          sendLocation(latitude, longitude);
        },
        () => {
          const lat = 22.5726 + Math.random() * 0.02;
          const lng = 88.3639 + Math.random() * 0.02;
          setPosition([lat, lng]);
          sendLocation(lat, lng);
        }
      );
      intervalRef.current = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setPosition([pos.coords.latitude, pos.coords.longitude]);
            sendLocation(pos.coords.latitude, pos.coords.longitude);
          },
          () => {
            setPosition(prev => {
              if (!prev) return [22.5726, 88.3639];
              const newLat = prev[0] + (Math.random() - 0.5) * 0.002;
              const newLng = prev[1] + (Math.random() - 0.5) * 0.002;
              sendLocation(newLat, newLng);
              return [newLat, newLng];
            });
          }
        );
      }, 5000);
    }
  };

  const stopSharing = () => {
    setSharing(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #18181B 0%, #27272A 100%)' }}>
      <header style={{ height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: '1px solid #333' }}>
        <button data-testid="back-btn" onClick={() => navigate('/conductor/dashboard')} style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#A1A1AA', background: 'none', border: 'none', fontWeight: 500 }}>
          <ArrowLeft size={18} /> <Bus size={18} color="#FACC15" /> <span style={{ fontFamily: 'Outfit', fontWeight: 700, color: '#fff' }}>Dashboard</span>
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          {connected ? <Wifi size={16} color="#10B981" /> : <WifiOff size={16} color="#EF4444" />}
          <span style={{ color: connected ? '#10B981' : '#EF4444', fontWeight: 600 }}>{connected ? 'Connected' : 'Offline'}</span>
        </div>
      </header>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 20px' }}>
        <div data-testid="conductor-live-map" style={{ borderRadius: 20, overflow: 'hidden', height: 360, marginBottom: 20, boxShadow: '0 12px 40px rgba(0,0,0,0.3)', border: '1px solid #3F3F46' }}>
          <MapContainer center={position || [22.5726, 88.3639]} zoom={14} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {position && <Marker position={position} icon={conductorIcon} />}
            <MoveMap position={position} />
          </MapContainer>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
          <div>
            <label style={{ fontSize: 12, color: '#A1A1AA', fontWeight: 600, marginBottom: 6, display: 'block' }}>ROUTE</label>
            <input data-testid="route-input" value={route} onChange={e => setRoute(e.target.value)} placeholder="e.g. Kolkata - Howrah" style={{ width: '100%', height: 44, borderRadius: 12, border: '1px solid #3F3F46', background: '#18181B', color: '#fff', padding: '0 14px', fontSize: 14 }} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: '#A1A1AA', fontWeight: 600, marginBottom: 6, display: 'block' }}>NEXT STOP</label>
            <input data-testid="next-stop-input" value={nextStop} onChange={e => setNextStop(e.target.value)} placeholder="e.g. Esplanade" style={{ width: '100%', height: 44, borderRadius: 12, border: '1px solid #3F3F46', background: '#18181B', color: '#fff', padding: '0 14px', fontSize: 14 }} />
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, color: '#A1A1AA', fontWeight: 600, marginBottom: 6, display: 'block' }}>STATUS</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {['on_time', 'delayed'].map(s => (
              <button data-testid={`status-${s}`} key={s} onClick={() => setStatus(s)} style={{ padding: '8px 20px', borderRadius: 10, fontWeight: 600, fontSize: 13, background: status === s ? (s === 'on_time' ? '#10B981' : '#EF4444') : '#3F3F46', color: '#fff', border: 'none', transition: 'background 0.2s' }}>
                {s === 'on_time' ? 'On Time' : 'Delayed'}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 20 }}>
          {[{ label: 'Bus', value: conductor.assigned_bus || 'N/A' }, { label: 'Updates', value: updates }, { label: 'Status', value: sharing ? 'Sharing' : 'Idle' }].map(s => (
            <div key={s.label} style={{ background: '#27272A', borderRadius: 14, padding: '16px 14px', border: '1px solid #3F3F46', textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#fff', fontFamily: 'Outfit' }}>{s.value}</div>
              <div style={{ fontSize: 12, color: '#A1A1AA', marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
        <button data-testid="toggle-sharing-btn" onClick={sharing ? stopSharing : startSharing} style={{ width: '100%', height: 56, borderRadius: 16, background: sharing ? '#EF4444' : '#10B981', color: '#fff', fontWeight: 700, fontSize: 17, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: sharing ? '0 8px 30px rgba(239,68,68,0.2)' : '0 8px 30px rgba(16,185,129,0.2)', transition: 'background 0.2s' }}>
          {sharing ? <><Square size={20} /> Stop Sharing</> : <><Navigation size={20} /> Start Sharing Location</>}
        </button>
      </div>
    </div>
  );
}
