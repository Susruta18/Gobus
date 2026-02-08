from flask import Flask, flash, render_template, request, redirect, url_for, session, jsonify, make_response
import os
import razorpay
import pymongo
from pymongo import MongoClient, ASCENDING
from bson.objectid import ObjectId
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import re
import requests
import time
import random
from flask_socketio import SocketIO, emit  # real-time websocket support
# ensure we point to the templates directory (not project root)
TEMPLATE_DIR = os.path.join(os.path.dirname(__file__), "templates")
app = Flask(__name__, template_folder=TEMPLATE_DIR)
# Initialize Socket.IO for real-time updates
socketio = SocketIO(app, cors_allowed_origins='*')
app.secret_key = os.getenv("FLASK_SECRET", "super_secret_key_123") # Change for production
MONGO_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
try:
    client = MongoClient(MONGO_URI)
    db = client["gobus_db"]
    print(f"✅ Connected to MongoDB at {MONGO_URI}")
except Exception as e:
    print(f"❌ Failed to connect to MongoDB: {e}")
    exit(1)

# Collections
users_col = db["users"]
buses_col = db["buses"]
bookings_col = db["bookings"]
passenger_details_col = db["passenger_details"]
payments_col = db["payments"]
bus_status_col = db["bus_status"]
conductors_col = db["conductors"]
# ---------- RAZORPAY CONFIG ----------
RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID")
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET")

razorpay_client = razorpay.Client(
    auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)
)
@app.route("/api/bus_update", methods=["POST"])
def update_bus_location():
    data = request.json

    bus_id = data.get("bus_id")
    lat = data.get("lat")
    lng = data.get("lng")
    speed = data.get("speed", 0)

    if not bus_id or not lat or not lng:
        return jsonify({"error": "Missing data"}), 400

    bus_data = {
        "bus_id": bus_id,
        "lat": lat,
        "lng": lng,
        "speed": speed,
        "timestamp": datetime.utcnow()
    }
    # Save to DB
    buses_col.update_one(
        {"bus_id": bus_id},
        {"$set": bus_data},
        upsert=True
    )
    # Send real-time update
    socketio.emit("bus_update", bus_data)
# -----------------------------------------
# API TO GET ALL LIVE BUSES
# -----------------------------------------
@app.route("/api/bus_status", methods=["GET"])
def get_all_buses():
    buses = list(buses_col.find({}, {"_id": 0}))
    return jsonify(buses)


# Socket.IO: accept location updates directly from clients (e.g. laptop tracker)
@socketio.on('location_update')
def handle_location_update(data):
    try:
        bus_id = data.get('bus_id') or f'client_{request.sid}'
        lat = data.get('lat')
        lng = data.get('lng')
        speed = data.get('speed', 0)

        if lat is None or lng is None:
            return

        bus_data = {
            "bus_id": bus_id,
            "lat": float(lat),
            "lng": float(lng),
            "speed": float(speed),
            "timestamp": datetime.utcnow()
        }

        # persist to DB for API consumers
        buses_col.update_one({"bus_id": bus_id}, {"$set": bus_data}, upsert=True)

        # broadcast to all connected clients
        socketio.emit('bus_update', bus_data)

    except Exception as e:
        print('Error handling location_update:', e)
# --- DATABASE MAINTENANCE & SEEDING ---
def db_maintenance():
    """Runs on startup to fix duplicates, create indexes, and seed data."""
    print("⚙️ Running Database Maintenance...")
    # 1. Fix Empty Emails (Set them to NULL/None so unique index ignores them)
    res = users_col.update_many({"email": ""}, {"$unset": {"email": ""}})
    if res.modified_count > 0:
        print(f"   - Unset {res.modified_count} empty email fields.")

    # 2. Fix Duplicates (Move duplicates to backup collection)
    pipeline = [
        {"$match": {"email": {"$exists": True, "$ne": None}}},
        {"$group": {"_id": "$email", "count": {"$sum": 1}, "ids": {"$push": "$_id"}}},
        {"$match": {"count": {"$gt": 1}}}
    ]
    duplicates = list(users_col.aggregate(pipeline))
    
    if duplicates:
        print(f"   - Found {len(duplicates)} duplicate email groups. Fixing...")
        moved_count = 0
        for doc in duplicates:
            ids = doc["ids"]
            # Keep the first one, move the rest
            ids_to_remove = ids[1:]
            
            # Backup
            docs_to_move = list(users_col.find({"_id": {"$in": ids_to_remove}}))
            if docs_to_move:
                db["users_duplicates"].insert_many(docs_to_move)
                users_col.delete_many({"_id": {"$in": ids_to_remove}})
                moved_count += len(ids_to_remove)
        print(f"   - Moved {moved_count} duplicate users to 'users_duplicates' collection.")

    # 3. Create Indexes (Safe)
    try:
        # Unique index on email (sparse allows multiple documents to have NO email, but unique otherwise)
        users_col.create_index([("email", ASCENDING)], unique=True, sparse=True)
        print("   - Verified Unique Index on 'users.email'")
    except Exception as e:
        print(f"   - Warning: Index creation failed (Manual check needed): {e}")

    # 4. Seed Initial Data (Idempotent)
    # Seed Test User
    if not users_col.find_one({"email": "test@example.com"}):
        users_col.insert_one({
            "first_name": "Test",
            "last_name": "User",
            "email": "test@example.com",
            "username": "testuser",
            "password": generate_password_hash("password123"),
            "phone": "9876543210",
            "created_at": datetime.utcnow()
        })
        print("   - Seeded 'testuser'")

    # Seed Buses
    if buses_col.count_documents({}) == 0:
        buses_col.insert_many([
            { "route_name": "City A → City B", "departure_time": "08:00", "arrival_time": "10:00", "price": 500, "type": "AC Sleeper", "seats_available": 40 },
            { "route_name": "City B → City A", "departure_time": "09:00", "arrival_time": "11:00", "price": 450, "type": "Non-AC Seater", "seats_available": 45 },
            { "route_name": "City C → City D", "departure_time": "12:00", "arrival_time": "14:30", "price": 700, "type": "Volvo AC", "seats_available": 30 }
        ])
        print("   - Seeded Buses")

# Safe: attempt to create unique sparse index for users.email without crashing app
try:
    # remove empty-string emails so sparse index will ignore them
    users_col.update_many({"email": ""}, {"$unset": {"email": ""}})

    # check for duplicate non-null emails first
    dup_pipeline = [
        {"$match": {"email": {"$exists": True, "$ne": None}}},
        {"$group": {"_id": "$email", "count": {"$sum": 1}}},
        {"$match": {"count": {"$gt": 1}}}
    ]
    duplicates = list(users_col.aggregate(dup_pipeline))
    if duplicates:
        print("Warning: duplicate emails exist. Resolve duplicates before creating unique index. Skipping index creation.")
    else:
        users_col.create_index([("email", ASCENDING)], unique=True, sparse=True)
        print("Created unique sparse index on users.email")
except Exception as e:
    print("Warning: could not create unique index on users.email:", repr(e))
# Add this inside your db_maintenance() function in app.py
def seed_conductor():
    if conductors_col.count_documents({}) == 0:
        conductors_col.insert_one({
            "username": "COND101",
            "password": "1234", # Password is "1234"
            "assigned_bus": "BUS-001"
        })
        print("   - Seeded Conductor: Username 'COND101' / Password '1234'")

# Make sure to call seed_conductor() inside db_maintenance()
# --- HELPER FUNCTIONS ---
def docs_to_list(cursor):
    """Converts MongoDB cursor to list of dicts with string IDs."""
    out = []
    for d in cursor:
        d["_id"] = str(d["_id"])
        out.append(d)
    return out

def doc_to_safe(doc):
    """Sanitizes document for frontend (removes password, stringifies ID)."""
    if not doc: return None
    d = dict(doc)
    d["_id"] = str(d["_id"])
    d.pop("password", None)
    return d
def _safe_endpoint(name: str) -> str:
    return "tpl_" + re.sub(r'[^0-9a-zA-Z_]', '_', name)

def make_view(template_name):
    def view():
        return render_template(template_name)
    view.__name__ = "view_" + template_name.replace(".", "_")
    return view
    
# --- DYNAMIC TEMPLATE ROUTES ---
# Auto-register all .html templates in the templates folder
TEMPLATE_FILES = [f for f in os.listdir(TEMPLATE_DIR) if f.endswith(".html")]
for t in TEMPLATE_FILES:
    name = t[:-5]  # remove .html
    view_func = make_view(t)
    # /name  (e.g. /login)
    try:
        app.add_url_rule("/" + name, endpoint=f"static_{name}", view_func=view_func, methods=["GET"])
    except AssertionError:
        pass
    # /name.html (e.g. /login.html)
    try:
        app.add_url_rule("/" + t, endpoint=f"static_{name}_html", view_func=view_func, methods=["GET"])
    except AssertionError:
        pass

# Add aliases for common typos used in templates/links
ALIASES = {
    # profile3.html links to "tikethistorty.html" (typo). Render actual tickethistorty.html at that URL.
    "/tikethistorty.html": "tickethistorty.html",
    "/tikethistorty": "tickethistorty.html",
    # also support /tickethistory -> same view (some templates call url_for('tickethistory'))
    "/tickethistory": "tickethistorty.html",
}
for alias_path, target_template in ALIASES.items():
    if target_template in TEMPLATE_FILES:
        endpoint_name = "alias_" + alias_path.strip("/").replace("/", "_").replace(".", "_")
        try:
            app.add_url_rule(alias_path, endpoint=endpoint_name, view_func=make_view(target_template), methods=["GET"])
        except AssertionError:
            pass

# --- MAIN ROUTES ---

# ... previous imports and setups ...

# --- MAIN ROUTES ---

@app.route('/')
def index():
    return render_template('welcome.html')

# [DELETED THE BROKEN LOGIN BLOCK HERE]

@app.route('/GoBus_homepage', methods=['GET'])
def home():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    
    # We fetch buses from DB to pass to the template
    buses = docs_to_list(buses_col.find({})) 
    return render_template('GoBus_homepage.html', buses=buses) 

# ... rest of code ...

@app.route('/manageprofile.html')
def manage_profile_view():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    user = users_col.find_one({"_id": ObjectId(session['user_id'])})
    return render_template('manageprofile.html', user=doc_to_safe(user))

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        data = request.form or request.get_json(silent=True) or {}
        first_name = data.get('first_name') or ""
        last_name = data.get('last_name') or ""
        username = data.get('username') or (first_name + " " + last_name).strip()
        email = data.get('email')
        phone = data.get('phone') 
        password = data.get('password')

        if not email or not password:
            return render_template('register.html', error="Email and password required.")

        try:
            users_col.insert_one({
        "username": username,
        "first_name": first_name,
        "last_name": last_name,
        "email": email,
        "phone": phone,
        "password": generate_password_hash(password),
        "created_at": datetime.utcnow()
 })
            
            # Auto-login after register
            user = users_col.find_one({"email": email})
            session['user_id'] = str(user["_id"])
            return redirect(url_for('profile'))

        except pymongo.errors.DuplicateKeyError:
            return render_template('register.html', error="Email already registered.")

    return render_template('register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        # Handle JSON (fetch) or Form Data
        data = request.get_json(silent=True) or request.form
        
        email_or_username = data.get('loginEmail') or data.get('email')
        password = data.get('loginPassword') or data.get('password')

        if not email_or_username or not password:
            resp = {"success": False, "message": "Email and Password required"}
            return jsonify(resp) if request.is_json else render_template('login.html', error=resp['message'])

        # Find user
        user = users_col.find_one({"$or": [{"email": email_or_username}, {"username": email_or_username}]})

        if user and check_password_hash(user["password"], password):
            session['user_id'] = str(user["_id"])
            username = user.get("username", "")

            if request.is_json:
                return jsonify(success=True, redirect=url_for('home'), username=username)
            else:
                return redirect(url_for('home'))
        
        # Login Failed
        if request.is_json:
            return jsonify(success=False, message="Invalid credentials")
        return render_template('login.html', error="Invalid credentials")

    return render_template('login.html')

@app.route('/profile', methods=['GET'])
def profile():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    user = users_col.find_one({"_id": ObjectId(session['user_id'])})
    return render_template('profile3.html', user=doc_to_safe(user))

@app.route('/get_current_user', methods=['GET'])
def get_current_user():
    if 'user_id' not in session:
        return jsonify({"error": "Not logged in"}), 401
    user = users_col.find_one({"_id": ObjectId(session['user_id'])})
    return jsonify(doc_to_safe(user) or {})

# ==========================================
# PASTE THIS CLEAN BLOCK IN THE EMPTY SPACE
# ==========================================

# --- PASSENGER DETAILS (Combined GET & POST) ---
@app.route('/passenger/details', methods=['GET', 'POST'])
def passenger_details():
    # 1. HANDLE FORM SUBMISSION (POST)
    if request.method == 'POST':
        data = request.form or request.get_json(silent=True) or {}

        # Safely convert Bus ID
        raw_bus_id = data.get("bus_id")
        bus_id_obj = None
        if raw_bus_id and ObjectId.is_valid(raw_bus_id):
            bus_id_obj = ObjectId(raw_bus_id)
        
        # Save Passenger Data
        passenger_doc = {
            "user_id": ObjectId(session['user_id']) if 'user_id' in session else None,
            "first_name": data.get("first_name"),
            "last_name": data.get("last_name"),
            "phone": data.get("phone"),
            "email": data.get("email"),
            "address": data.get("address"),
            "from": data.get("source"),
            "to": data.get("destination"),
            "seats": data.get("seats"),
            "bus_id": bus_id_obj,
            "journey_date": data.get("journey_date"),
            "created_at": datetime.utcnow()
        }
        res = passenger_details_col.insert_one(passenger_doc)
        
        # Create Pending Booking
        booking_doc = {
            "user_id": ObjectId(session['user_id']) if 'user_id' in session else None,
            "passenger_id": res.inserted_id,
            "bus_id": bus_id_obj,
            "seats": data.get("seats"),
            "travel_date": data.get("journey_date"),
            "from": data.get("source"),
            "to": data.get("destination"),
            "status": "pending",
            "otp": None,
            "otp_verified": False,
            "booked_at": datetime.utcnow()
        }
        booking_res = bookings_col.insert_one(booking_doc)
        session['booking_id'] = str(booking_res.inserted_id)
        
        # Redirect to Payment
        if request.is_json:
            return jsonify(success=True, redirect=url_for('payment'))
        return redirect(url_for('payment'))

    # 2. HANDLE PAGE LOAD (GET)
    params = {k: request.args.get(k) for k in ('bus_id','seats','journey_date','source','destination')}
    user = None
    if 'user_id' in session:
        user = users_col.find_one({"_id": ObjectId(session['user_id'])})
    return render_template('passenger_details.html', params=params, user=doc_to_safe(user))


@app.route('/update_profile', methods=['POST'])
def update_profile():
    if 'user_id' not in session:
        return jsonify(success=False, message="Not logged in"), 401
    
    data = request.get_json(silent=True) or request.form
    update_fields = {}
    
    # Only allow specific fields to be updated
    allowed_fields = ["phone", "address", "city", "state", "first_name", "last_name"]
    for field in allowed_fields:
        if data.get(field):
            update_fields[field] = data.get(field)

    if update_fields:
        users_col.update_one({"_id": ObjectId(session['user_id'])}, {"$set": update_fields})
    
    return jsonify(success=True)


@app.route('/book', methods=['POST'])
def book():
    # 🔐 Login check
    if 'user_id' not in session:
        return jsonify({"error": "Login required"}), 401

    data = request.get_json(silent=True) or request.form

    # ❌ Do NOT generate OTP here
    # OTP must be generated after payment
    otp = None

    booking_doc = {
        "user_id": ObjectId(session['user_id']),
        "bus_id": ObjectId(data.get('bus_id')) if data.get('bus_id') else None,
        "seats": data.get('seats'),
        "travel_date": data.get('journey_date'),
        "from": data.get('source'),
        "to": data.get('destination'),
        "status": "pending",          # ✅ correct state
        "otp": otp,                   # None for now
        "otp_verified": False,
        "booked_at": datetime.utcnow()
    }

    # ✅ Insert booking
    result = bookings_col.insert_one(booking_doc)

    # ✅ Save booking_id in session for payment flow
    session["booking_id"] = str(result.inserted_id)

    return jsonify({
        "message": "Booking created. Proceed to payment.",
        "booking_id": str(result.inserted_id)
    }), 201
    

@app.route('/payment', methods=['GET'])
def payment():
    booking_id = session.get("booking_id")
    if not booking_id:
        return redirect(url_for("home"))

    booking = bookings_col.find_one({"_id": ObjectId(booking_id)})
    if not booking:
        return "Booking not found", 404

    passenger = passenger_details_col.find_one(
        {"_id": booking.get("passenger_id")}
    )

    bus = buses_col.find_one(
        {"_id": booking.get("bus_id")}
    )

    ticket_view = {
        "passenger": (
            f"{passenger.get('first_name')} {passenger.get('last_name')}"
            if passenger else "N/A"
        ),
        "bus": bus.get("type") if bus else "N/A",
        "route": f"{booking.get('from')} → {booking.get('to')}",
        "date": booking.get("travel_date"),
        "seat": booking.get("seats"),
        "otp": booking.get("otp"),
        "booking_id": str(booking["_id"])
    }

    return render_template(
        "GoBus - Payment Page.html",
        ticket=ticket_view
    )


@app.route("/payment_success", methods=["POST"])
def payment_success():
    if 'user_id' not in session:
        return redirect(url_for('login'))

    payment_id = (
        request.form.get("razorpay_payment_id")
        or request.form.get("razorpay_payment_link")
    )

    if not payment_id:
        return "Payment reference missing", 400

    booking_id = session.get("booking_id")
    if not booking_id:
        return "Booking not found", 400

    # 🔐 GENERATE OTP HERE
    otp = str(random.randint(1000, 9999))

    # UPDATE BOOKING
    bookings_col.update_one(
        {"_id": ObjectId(booking_id)},
        {"$set": {
            "status": "confirmed",
            "otp": otp,
            "otp_verified": False,
            "payment_id": payment_id,
            "otp_created_at": datetime.utcnow()
        }}
    )

    # FETCH UPDATED DATA
    booking = bookings_col.find_one({"_id": ObjectId(booking_id)})
    passenger = passenger_details_col.find_one({"_id": booking.get("passenger_id")})
    bus = buses_col.find_one({"_id": booking.get("bus_id")})

    ticket_view = {
        "passenger": f"{passenger.get('first_name')} {passenger.get('last_name')}",
        "bus": bus.get("type") if bus else "N/A",
        "route": f"{booking.get('from')} → {booking.get('to')}",
        "date": booking.get("travel_date"),
        "seat": booking.get("seats"),
        "otp": otp,  # ✅ NOW AVAILABLE
        "booking_id": str(booking["_id"])
    }

    # ✅ RENDER SAME PAGE AGAIN
    return render_template("afterpay_interface.html", ticket=ticket_view)


@app.route('/tickets', methods=['GET'])
def tickets():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    
    # Fetch tickets and sort by newest first
    user_tickets = docs_to_list(bookings_col.find({"user_id": ObjectId(session['user_id'])}).sort("booked_at", -1))
    return render_template('ticket_history.html', tickets=user_tickets)

@app.route('/ticket-success')
def ticket_success():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    return render_template('ticket_success.html')
# Alias for compatibility with your template links
@app.route('/tickethistory')
def tickethistory_alias():
    return tickets()
@app.route('/ticket/<booking_id>')
def view_ticket_by_id(booking_id):
    if 'user_id' not in session:
        return redirect(url_for('login'))
    
    booking = bookings_col.find_one({"_id": ObjectId(booking_id)})
    if not booking:
        return "Ticket not found", 404

    # Create a nice dictionary for the template
    ticket_data = {
        "route": f"{booking.get('from')} → {booking.get('to')}",
        "seat": booking.get("seats"),
        "date": booking.get("travel_date"),
        "time": booking.get("booked_at").strftime("%I:%M %p"),
        "otp": booking.get("otp")
    }
    return render_template("ticket_success.html", ticket=ticket_data)

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))
@app.route("/voice_otp", methods=["GET", "POST"])
def voice_otp():
    otp = request.args.get("otp", "0000")

    return f"""
<Response>
    <Say>
        Your Go Bus ticket verification code is
        { ' '.join(otp) }.
        I repeat.
        { ' '.join(otp) }.
        Thank you for travelling with Go Bus.
    </Say>
</Response>
""", 200, {"Content-Type": "text/xml"}

# debug helper to list templates (optional but useful)
@app.route('/_list_templates')
def _list_templates():
    files = []
    for root, _, filenames in os.walk(app.template_folder):
        for f in filenames:
            files.append(os.path.relpath(os.path.join(root, f), app.template_folder))
    return jsonify(sorted(files))

# Live tracking API endpoints and livestatus view
@app.route('/api/bus_status', methods=['GET'])
def api_get_bus_status():
    """Return all current bus statuses as JSON."""
    docs = list(bus_status_col.find({}))
    out = []
    for d in docs:
        out.append({
            "bus_id": d.get("bus_id"),
            "lat": d.get("lat"),
            "lng": d.get("lng"),
            "speed": d.get("speed"),
            "status": d.get("status"),
            "route": d.get("route"),
            "next_stop": d.get("next_stop"),
            "updated_at": d.get("updated_at").isoformat() if d.get("updated_at") else None
        })
    return jsonify(out)


@app.route('/api/bus_status', methods=['POST'])
def api_update_bus_status():
    """Accepts bus location updates (bus_id, lat, lng, speed, status, route, next_stop)."""
    data = request.get_json(silent=True) or request.form
    bus_id = data.get('bus_id') or data.get('vehicle')
    if not bus_id:
        return jsonify({"error": "bus_id required"}), 400
    try:
        lat = float(data.get('lat'))
        lng = float(data.get('lng'))
    except (TypeError, ValueError):
        return jsonify({"error": "lat and lng required and must be numbers"}), 400
    speed = float(data.get('speed') or 0)
    # optional accuracy, may come from navigator.geolocation
    try:
        accuracy = float(data.get('accuracy')) if data.get('accuracy') is not None else None
    except (TypeError, ValueError):
        accuracy = None
    status = data.get('status') or 'on_time'
    route = data.get('route')
    next_stop = data.get('next_stop')
    doc = {
        "bus_id": bus_id,
        "lat": lat,
        "lng": lng,
        "speed": speed,
        "accuracy": accuracy,
        "status": status,
        "route": route,
        "next_stop": next_stop,
        "updated_at": datetime.utcnow()
    }
    bus_status_col.update_one({"bus_id": bus_id}, {"$set": doc}, upsert=True)
    # Broadcast update to connected websocket clients
    try:
        out = dict(doc)
        out['updated_at'] = out['updated_at'].isoformat() if out.get('updated_at') else None
        socketio.emit('live_location', out, broadcast=True)
    except Exception as e:
        app.logger.debug('Socket emit failed: %s', e)
    return jsonify({"success": True})



def home():
    statuses = ["Pending", "Approved", "Rejected"]
    return render_template("index.html", statuses=statuses)

# Demo: Seed a few simulated buses for testing (idempotent)
@app.route('/api/seed_demo_buses', methods=['POST'])
def api_seed_demo_buses():
    """Seed N demo buses near a central location and return their statuses."""
    try:
        payload = request.get_json(silent=True) or {}
        count = int(payload.get('count', 3))
    except Exception:
        count = 3
    center_lat, center_lng = 22.5726, 88.3639
    demos = []
    for i in range(1, count + 1):
        bus_id = f"SIM-{i}"
        lat = center_lat + (i - 1) * 0.01
        lng = center_lng + (i - 1) * 0.01
        doc = {
            "bus_id": bus_id,
            "lat": round(lat, 6),
            "lng": round(lng, 6),
            "speed": 20 + i,
            "status": "on_time",
            "route": f"DemoRoute-{i}",
            "next_stop": "",
            "updated_at": datetime.utcnow()
        }
        bus_status_col.update_one({"bus_id": bus_id}, {"$set": doc}, upsert=True)
        # convert updated_at to iso for response
        d = dict(doc)
        d['updated_at'] = doc['updated_at'].isoformat()
        demos.append(d)

    return jsonify(demos)


@socketio.on('location_update')
def handle_location_update(data):
    """Handle socket.io location_update events from buses/devices and broadcast to clients."""
    bus_id = data.get('bus_id') or data.get('vehicle')
    if not bus_id:
        return
    try:
        lat = float(data.get('lat'))
        lng = float(data.get('lng'))
    except (TypeError, ValueError):
        return
    doc = {
        'bus_id': bus_id,
        'lat': lat,
        'lng': lng,
        'speed': float(data.get('speed') or 0),
        'status': data.get('status') or 'on_time',
        'route': data.get('route'),
        'next_stop': data.get('next_stop'),
        'updated_at': datetime.utcnow()
    }
    bus_status_col.update_one({'bus_id': bus_id}, {'$set': doc}, upsert=True)
    out = dict(doc)
    out['updated_at'] = out['updated_at'].isoformat()
    socketio.emit('live_location', out, broadcast=True)

# View: Live status page (served at /livestatus)
@app.route('/livestatus', methods=['GET'])
def livestatus():
    # initial statuses are loaded by the page via JS, but we provide them as context too
    statuses = docs_to_list(bus_status_col.find({}))
    return render_template('reactivelive_status.html', statuses=statuses)

# Map view for the Leaflet websocket demo
@app.route('/map', methods=['GET'])
def map_view():
    return render_template('map.html')

# ensure 'tickethistory' endpoint exists and reuses the tickets view
if 'tickethistory' not in app.view_functions and 'tickets' in app.view_functions:
    app.add_url_rule('/tickethistory', endpoint='tickethistory', view_func=app.view_functions['tickets'], methods=['GET'])
    app.add_url_rule('/tickethistory.html', endpoint='tickethistory_html', view_func=app.view_functions['tickets'], methods=['GET'])
@app.route('/payment-history')
def payment_history():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    
    # Fetch payments
    user_payments = docs_to_list(payments_col.find({"user_id": ObjectId(session['user_id'])}))
    return render_template('pymenthistorty2.html', payments=user_payments)


# -----------------------------------------
# CONDUCTOR ROUTES (Add this to app.py)
# -----------------------------------------

@app.route('/conductor/login', methods=['GET', 'POST'])
def conductor_login():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')

        # Find conductor in the 'conductors' collection
        conductor = conductors_col.find_one({"username": username})

        if conductor and check_password_hash(conductor['password'], password):
            session['conductor_id'] = str(conductor['_id'])
            return redirect(url_for('conductor_dashboard'))
        else:
            return render_template('conductor_login.html', error="Invalid ID or Password")

    return render_template('conductor_login.html')

@app.route('/conductor/dashboard')
def conductor_dashboard():
    if 'conductor_id' not in session:
        return redirect(url_for('conductor_login'))
    
    # Fetch all confirmed bookings for today (logic can be expanded)
    passengers = docs_to_list(bookings_col.find({"status": "confirmed"}))
    return render_template('conductor_dashboard.html', passengers=passengers)

# Conductor live share page
@app.route('/conductor/live')
def conductor_live():
    if 'conductor_id' not in session:
        return redirect(url_for('conductor_login'))
    return render_template('conductor_live_update.html')

@app.route('/conductor/verify', methods=['GET', 'POST'])
def verify_otp():
    if 'conductor_id' not in session:
        return redirect(url_for('conductor_login'))

    if request.method == 'POST':
        otp_input = request.form.get('otp')

        # 1. Search for the booking with this OTP
        booking = bookings_col.find_one({"otp": otp_input})

        if booking:
            # 2. Check if already used
            if booking.get('otp_verified'):
                flash(f"⚠️ OTP {otp_input} was already used!", "error")
            else:
                # 3. Mark as verified in Database
                bookings_col.update_one(
                    {"_id": booking['_id']},
                    {"$set": {"otp_verified": True, "verified_at": datetime.utcnow()}}
                )
                flash(f"✅ Success! Seat {booking.get('seats')} Verified.", "success")
        else:
            flash("❌ Invalid OTP. Please try again.", "error")

    return render_template('verify.html')
# --- START APP ---
if __name__ == '__main__':

    # Run DB maintenance once before starting server
    db_maintenance()
    print("🚀 GoBus Server Starting with Socket.IO...")
    socketio.run(app, port=5000, debug=True)

