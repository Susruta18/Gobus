import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Welcome from './pages/Welcome';
import Auth from './pages/Auth';
import Home from './pages/Home';
import BookSeat from './pages/BookSeat';
import PassengerDetails from './pages/PassengerDetails';
import Payment from './pages/Payment';
import TicketSuccess from './pages/TicketSuccess';
import TicketHistory from './pages/TicketHistory';
import Profile from './pages/Profile';
import ManageProfile from './pages/ManageProfile';
import LiveStatus from './pages/LiveStatus';
import ConductorLogin from './pages/ConductorLogin';
import ConductorDashboard from './pages/ConductorDashboard';
import ConductorVerify from './pages/ConductorVerify';
import ConductorLive from './pages/ConductorLive';
import './App.css';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('gobus_token');
  return token ? children : <Navigate to="/auth" />;
}

function ConductorProtectedRoute({ children }) {
  const token = localStorage.getItem('conductor_token');
  return token ? children : <Navigate to="/conductor/login" />;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
        <Route path="/book" element={<ProtectedRoute><BookSeat /></ProtectedRoute>} />
        <Route path="/passenger-details" element={<ProtectedRoute><PassengerDetails /></ProtectedRoute>} />
        <Route path="/payment" element={<ProtectedRoute><Payment /></ProtectedRoute>} />
        <Route path="/ticket-success" element={<ProtectedRoute><TicketSuccess /></ProtectedRoute>} />
        <Route path="/tickets" element={<ProtectedRoute><TicketHistory /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/manage-profile" element={<ProtectedRoute><ManageProfile /></ProtectedRoute>} />
        <Route path="/live-status" element={<ProtectedRoute><LiveStatus /></ProtectedRoute>} />
        <Route path="/conductor/login" element={<ConductorLogin />} />
        <Route path="/conductor/dashboard" element={<ConductorProtectedRoute><ConductorDashboard /></ConductorProtectedRoute>} />
        <Route path="/conductor/verify" element={<ConductorProtectedRoute><ConductorVerify /></ConductorProtectedRoute>} />
        <Route path="/conductor/live" element={<ConductorProtectedRoute><ConductorLive /></ConductorProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
