# GoBus - Smart City Bus Booking & Live Tracking

## Original Problem Statement
Build a GoBus bus ticket booking system with OTP verification. Features include user registration/login, bus search & booking with seat selection, OTP-based ticket verification, real-time bus tracking (conductor sends manual location, user gets live updates via WebSocket), conductor portal (login, dashboard, OTP verification, live location sharing), payment flow, ticket history, and profile management. Design should be professional, attractive, and beautiful.

## Architecture
- **Frontend**: React.js with React Router, Framer Motion, Leaflet maps, Socket.IO client
- **Backend**: FastAPI with Python-SocketIO, PyMongo, JWT auth, BCrypt password hashing
- **Database**: MongoDB (collections: users, buses, bookings, passenger_details, payments, bus_status, conductors)
- **Real-time**: WebSocket via Socket.IO for live bus location broadcasting

## User Personas
1. **Bus Passenger**: Daily commuters in Indian cities who search, book, and track buses
2. **Bus Conductor**: Verifies passenger OTPs and shares live bus location

## Core Requirements
- User auth (register/login with JWT)
- Bus search & filtering by type
- Seat selection with visual bus layout
- OTP-based ticket verification (mock for demo)
- Real-time bus tracking on Leaflet map
- Conductor portal with OTP verification and live location sharing
- Profile management
- Ticket history

## What's Been Implemented (March 7, 2026)
- Full backend API: auth, buses, bookings, payments, conductor, bus tracking, WebSocket
- 15+ frontend pages: Welcome, Auth, Home, BookSeat, PassengerDetails, Payment, TicketSuccess, TicketHistory, Profile, ManageProfile, LiveStatus, ConductorLogin, ConductorDashboard, ConductorVerify, ConductorLive
- WebSocket real-time tracking with Leaflet maps
- Mock payment & OTP generation
- Seeded demo data (5 buses, 1 test user, 1 conductor)
- All tests passing (100% backend + frontend)

## Prioritized Backlog
### P0 (Done)
- [x] User auth flow
- [x] Bus booking flow end-to-end
- [x] OTP generation and verification
- [x] Real-time bus tracking
- [x] Conductor portal

### P1 (Next)
- [ ] Twilio SMS integration for real OTP
- [ ] Real payment gateway (Stripe/Razorpay)
- [ ] Push notifications for bus arrival
- [ ] Route optimization and ETA predictions

### P2 (Future)
- [ ] Multi-language support (Hindi, Bengali)
- [ ] Offline ticket support
- [ ] Bus ratings and reviews
- [ ] Admin dashboard for fleet management
- [ ] Mobile app (React Native)
