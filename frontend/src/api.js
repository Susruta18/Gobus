const API = process.env.REACT_APP_BACKEND_URL;

function getHeaders(withAuth = true) {
  const headers = { 'Content-Type': 'application/json' };
  if (withAuth) {
    const token = localStorage.getItem('gobus_token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

function getConductorHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('conductor_token');
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function handleResponse(res) {
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Request failed');
  return data;
}

export const api = {
  register: (data) => fetch(`${API}/api/auth/register`, { method: 'POST', headers: getHeaders(false), body: JSON.stringify(data) }).then(handleResponse),
  login: (data) => fetch(`${API}/api/auth/login`, { method: 'POST', headers: getHeaders(false), body: JSON.stringify(data) }).then(handleResponse),
  getMe: () => fetch(`${API}/api/auth/me`, { headers: getHeaders() }).then(handleResponse),
  updateProfile: (data) => fetch(`${API}/api/profile`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  getBuses: (search = '', busType = '') => fetch(`${API}/api/buses?search=${search}&bus_type=${busType}`, { headers: getHeaders() }).then(handleResponse),
  getBus: (id) => fetch(`${API}/api/buses/${id}`, { headers: getHeaders() }).then(handleResponse),
  createBooking: (data) => fetch(`${API}/api/bookings`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  payBooking: (bookingId, data) => fetch(`${API}/api/bookings/${bookingId}/pay`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  getBookings: () => fetch(`${API}/api/bookings`, { headers: getHeaders() }).then(handleResponse),
  getBooking: (id) => fetch(`${API}/api/bookings/${id}`, { headers: getHeaders() }).then(handleResponse),
  conductorLogin: (data) => fetch(`${API}/api/conductor/login`, { method: 'POST', headers: getHeaders(false), body: JSON.stringify(data) }).then(handleResponse),
  conductorVerifyOTP: (data) => fetch(`${API}/api/conductor/verify-otp`, { method: 'POST', headers: getConductorHeaders(), body: JSON.stringify(data) }).then(handleResponse),
  conductorBookings: () => fetch(`${API}/api/conductor/bookings`, { headers: getConductorHeaders() }).then(handleResponse),
  updateBusStatus: (data) => fetch(`${API}/api/bus-status`, { method: 'POST', headers: getHeaders(false), body: JSON.stringify(data) }).then(handleResponse),
  getBusStatus: () => fetch(`${API}/api/bus-status`, { headers: getHeaders(false) }).then(handleResponse),
  seedDemoBuses: () => fetch(`${API}/api/seed-demo-buses`, { method: 'POST', headers: getHeaders(false) }).then(handleResponse),
};
