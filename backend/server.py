import os
import random
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pymongo import MongoClient, ASCENDING
from bson import ObjectId
from passlib.context import CryptContext
from jose import jwt, JWTError
import socketio

# --- Config ---
MONGO_URL = os.environ.get("MONGO_URL")
DB_NAME = os.environ.get("DB_NAME", "gobus_db")
SECRET_KEY = os.environ.get("JWT_SECRET", "gobus_jwt_secret_key_2025")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

# --- App Setup ---
sio = socketio.AsyncServer(async_mode="asgi", cors_allowed_origins="*")
app = FastAPI(title="GoBus API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

socket_app = socketio.ASGIApp(sio, app, socketio_path="/api/socket.io")

# --- Database ---
client = MongoClient(MONGO_URL)
db = client[DB_NAME]
users_col = db["users"]
buses_col = db["buses"]
bookings_col = db["bookings"]
passenger_details_col = db["passenger_details"]
payments_col = db["payments"]
bus_status_col = db["bus_status"]
conductors_col = db["conductors"]

# --- Auth ---
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def create_token(data: dict):
    to_encode = data.copy()
    to_encode["exp"] = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def verify_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None


def get_current_user(request: Request):
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = verify_token(auth[7:])
    if not payload or "user_id" not in payload:
        raise HTTPException(status_code=401, detail="Invalid token")
    return payload


def get_current_conductor(request: Request):
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = verify_token(auth[7:])
    if not payload or "conductor_id" not in payload:
        raise HTTPException(status_code=401, detail="Invalid conductor token")
    return payload


def doc_safe(doc):
    if not doc:
        return None
    d = dict(doc)
    d["id"] = str(d.pop("_id"))
    d.pop("password", None)
    for k, v in d.items():
        if isinstance(v, ObjectId):
            d[k] = str(v)
        if isinstance(v, datetime):
            d[k] = v.isoformat()
    return d


def docs_list(cursor):
    return [doc_safe(d) for d in cursor]


# --- Models ---
class RegisterModel(BaseModel):
    first_name: str
    last_name: str = ""
    email: str
    phone: str = ""
    password: str


class LoginModel(BaseModel):
    email: str
    password: str


class BookingModel(BaseModel):
    bus_id: str
    seats: str
    journey_date: str
    source: str
    destination: str
    first_name: str = ""
    last_name: str = ""
    phone: str = ""
    email: str = ""


class PaymentModel(BaseModel):
    booking_id: str
    payment_method: str = "mock"


class ProfileUpdateModel(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None


class ConductorLoginModel(BaseModel):
    username: str
    password: str


class OTPVerifyModel(BaseModel):
    otp: str


class BusLocationModel(BaseModel):
    bus_id: str
    lat: float
    lng: float
    speed: float = 0
    accuracy: Optional[float] = None
    status: str = "on_time"
    route: str = ""
    next_stop: str = ""


# --- Seed Data ---
def seed_database():
    # Seed test user
    if not users_col.find_one({"email": "test@example.com"}):
        users_col.insert_one({
            "first_name": "Test",
            "last_name": "User",
            "email": "test@example.com",
            "username": "testuser",
            "password": pwd_context.hash("password123"),
            "phone": "9876543210",
            "created_at": datetime.now(timezone.utc)
        })

    # Seed buses
    if buses_col.count_documents({}) == 0:
        buses_col.insert_many([
            {"bus_id": "BUS-001", "route_name": "Kolkata - Howrah", "departure_time": "08:00", "arrival_time": "10:00", "price": 150, "type": "Express", "seats_available": 40, "source": "Kolkata", "destination": "Howrah"},
            {"bus_id": "BUS-002", "route_name": "Howrah - Barasat", "departure_time": "09:00", "arrival_time": "11:00", "price": 120, "type": "AC Bus", "seats_available": 45, "source": "Howrah", "destination": "Barasat"},
            {"bus_id": "BUS-003", "route_name": "Barasat - Dumdum", "departure_time": "12:00", "arrival_time": "14:30", "price": 200, "type": "Volvo AC", "seats_available": 30, "source": "Barasat", "destination": "Dumdum"},
            {"bus_id": "BUS-004", "route_name": "Dumdum - Kolkata", "departure_time": "15:00", "arrival_time": "17:00", "price": 100, "type": "Local", "seats_available": 50, "source": "Dumdum", "destination": "Kolkata"},
            {"bus_id": "BUS-005", "route_name": "Kolkata - Barasat", "departure_time": "16:30", "arrival_time": "18:30", "price": 180, "type": "AC Sleeper", "seats_available": 35, "source": "Kolkata", "destination": "Barasat"},
        ])

    # Seed conductor
    if conductors_col.count_documents({}) == 0:
        conductors_col.insert_one({
            "username": "COND101",
            "password": pwd_context.hash("1234"),
            "assigned_bus": "BUS-001",
            "name": "Rajesh Kumar"
        })

    # Create indexes
    try:
        users_col.create_index([("email", ASCENDING)], unique=True, sparse=True)
    except Exception:
        pass


seed_database()


# --- Auth Routes ---
@app.post("/api/auth/register")
async def register(data: RegisterModel):
    if users_col.find_one({"email": data.email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    user_doc = {
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "password": pwd_context.hash(data.password),
        "created_at": datetime.now(timezone.utc)
    }
    result = users_col.insert_one(user_doc)
    token = create_token({"user_id": str(result.inserted_id), "email": data.email})
    return {"token": token, "user": doc_safe(users_col.find_one({"_id": result.inserted_id}))}


@app.post("/api/auth/login")
async def login(data: LoginModel):
    user = users_col.find_one({"$or": [{"email": data.email}, {"username": data.email}]})
    if not user or not pwd_context.verify(data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_token({"user_id": str(user["_id"]), "email": user.get("email", "")})
    return {"token": token, "user": doc_safe(user)}


@app.get("/api/auth/me")
async def get_me(current_user=Depends(get_current_user)):
    user = users_col.find_one({"_id": ObjectId(current_user["user_id"])})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return doc_safe(user)


# --- Profile ---
@app.put("/api/profile")
async def update_profile(data: ProfileUpdateModel, current_user=Depends(get_current_user)):
    update_fields = {k: v for k, v in data.dict().items() if v is not None}
    if update_fields:
        users_col.update_one({"_id": ObjectId(current_user["user_id"])}, {"$set": update_fields})
    user = users_col.find_one({"_id": ObjectId(current_user["user_id"])})
    return doc_safe(user)


# --- Buses ---
@app.get("/api/buses")
async def list_buses(search: str = "", bus_type: str = ""):
    query = {}
    if search:
        query["$or"] = [
            {"route_name": {"$regex": search, "$options": "i"}},
            {"source": {"$regex": search, "$options": "i"}},
            {"destination": {"$regex": search, "$options": "i"}},
            {"bus_id": {"$regex": search, "$options": "i"}},
        ]
    if bus_type and bus_type != "All":
        query["type"] = {"$regex": bus_type, "$options": "i"}
    buses = docs_list(buses_col.find(query))
    return buses


@app.get("/api/buses/{bus_id}")
async def get_bus(bus_id: str):
    bus = buses_col.find_one({"_id": ObjectId(bus_id)})
    if not bus:
        bus = buses_col.find_one({"bus_id": bus_id})
    if not bus:
        raise HTTPException(status_code=404, detail="Bus not found")
    return doc_safe(bus)


# --- Booking ---
@app.post("/api/bookings")
async def create_booking(data: BookingModel, current_user=Depends(get_current_user)):
    user_id = current_user["user_id"]

    # Save passenger details
    passenger_doc = {
        "user_id": user_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "email": data.email,
        "source": data.source,
        "destination": data.destination,
        "seats": data.seats,
        "bus_id": data.bus_id,
        "journey_date": data.journey_date,
        "created_at": datetime.now(timezone.utc)
    }
    passenger_result = passenger_details_col.insert_one(passenger_doc)

    # Create booking
    booking_doc = {
        "user_id": user_id,
        "passenger_id": str(passenger_result.inserted_id),
        "bus_id": data.bus_id,
        "seats": data.seats,
        "travel_date": data.journey_date,
        "source": data.source,
        "destination": data.destination,
        "status": "pending",
        "otp": None,
        "otp_verified": False,
        "booked_at": datetime.now(timezone.utc)
    }
    result = bookings_col.insert_one(booking_doc)
    return {"booking_id": str(result.inserted_id), "status": "pending"}


@app.post("/api/bookings/{booking_id}/pay")
async def process_payment(booking_id: str, data: PaymentModel, current_user=Depends(get_current_user)):
    booking = bookings_col.find_one({"_id": ObjectId(booking_id), "user_id": current_user["user_id"]})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    otp = str(random.randint(1000, 9999))

    bookings_col.update_one(
        {"_id": ObjectId(booking_id)},
        {"$set": {
            "status": "confirmed",
            "otp": otp,
            "otp_verified": False,
            "payment_method": data.payment_method,
            "paid_at": datetime.now(timezone.utc)
        }}
    )

    payments_col.insert_one({
        "user_id": current_user["user_id"],
        "booking_id": booking_id,
        "payment_method": data.payment_method,
        "amount": 0,
        "created_at": datetime.now(timezone.utc)
    })

    updated = bookings_col.find_one({"_id": ObjectId(booking_id)})
    return {"otp": otp, "booking": doc_safe(updated)}


@app.get("/api/bookings")
async def get_bookings(current_user=Depends(get_current_user)):
    bookings = bookings_col.find({"user_id": current_user["user_id"]}).sort("booked_at", -1)
    result = []
    for b in bookings:
        safe = doc_safe(b)
        # Get bus info
        bus = None
        if b.get("bus_id"):
            bus = buses_col.find_one({"_id": ObjectId(b["bus_id"])}) if ObjectId.is_valid(b["bus_id"]) else buses_col.find_one({"bus_id": b["bus_id"]})
        if bus:
            safe["bus_type"] = bus.get("type", "")
            safe["route_name"] = bus.get("route_name", "")
            safe["price"] = bus.get("price", 0)
        result.append(safe)
    return result


@app.get("/api/bookings/{booking_id}")
async def get_booking(booking_id: str, current_user=Depends(get_current_user)):
    booking = bookings_col.find_one({"_id": ObjectId(booking_id), "user_id": current_user["user_id"]})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    safe = doc_safe(booking)
    bus = None
    if booking.get("bus_id"):
        bus = buses_col.find_one({"_id": ObjectId(booking["bus_id"])}) if ObjectId.is_valid(booking["bus_id"]) else None
    if bus:
        safe["bus_type"] = bus.get("type", "")
        safe["route_name"] = bus.get("route_name", "")
        safe["price"] = bus.get("price", 0)
    return safe


# --- Conductor Routes ---
@app.post("/api/conductor/login")
async def conductor_login(data: ConductorLoginModel):
    conductor = conductors_col.find_one({"username": data.username})
    if not conductor or not pwd_context.verify(data.password, conductor["password"]):
        raise HTTPException(status_code=401, detail="Invalid conductor credentials")
    token = create_token({"conductor_id": str(conductor["_id"]), "username": data.username, "assigned_bus": conductor.get("assigned_bus", "")})
    return {"token": token, "conductor": doc_safe(conductor)}


@app.post("/api/conductor/verify-otp")
async def conductor_verify_otp(data: OTPVerifyModel, conductor=Depends(get_current_conductor)):
    booking = bookings_col.find_one({"otp": data.otp, "status": "confirmed"})
    if not booking:
        raise HTTPException(status_code=404, detail="Invalid OTP")
    if booking.get("otp_verified"):
        raise HTTPException(status_code=400, detail="OTP already verified")
    bookings_col.update_one(
        {"_id": booking["_id"]},
        {"$set": {"otp_verified": True, "verified_at": datetime.now(timezone.utc)}}
    )
    return {"message": f"Seat {booking.get('seats', 'N/A')} verified successfully", "booking": doc_safe(bookings_col.find_one({"_id": booking["_id"]}))}


@app.get("/api/conductor/bookings")
async def conductor_bookings(conductor=Depends(get_current_conductor)):
    bookings = bookings_col.find({"status": "confirmed"}).sort("booked_at", -1)
    return docs_list(bookings)


# --- Bus Tracking ---
@app.post("/api/bus-status")
async def update_bus_status(data: BusLocationModel):
    doc = {
        "bus_id": data.bus_id,
        "lat": data.lat,
        "lng": data.lng,
        "speed": data.speed,
        "accuracy": data.accuracy,
        "status": data.status,
        "route": data.route,
        "next_stop": data.next_stop,
        "updated_at": datetime.now(timezone.utc)
    }
    bus_status_col.update_one({"bus_id": data.bus_id}, {"$set": doc}, upsert=True)

    # Broadcast via socket
    emit_doc = dict(doc)
    emit_doc["updated_at"] = emit_doc["updated_at"].isoformat()
    await sio.emit("live_location", emit_doc)

    return {"success": True}


@app.get("/api/bus-status")
async def get_bus_status():
    statuses = list(bus_status_col.find({}, {"_id": 0}))
    for s in statuses:
        if isinstance(s.get("updated_at"), datetime):
            s["updated_at"] = s["updated_at"].isoformat()
    return statuses


@app.post("/api/seed-demo-buses")
async def seed_demo_buses():
    center_lat, center_lng = 22.5726, 88.3639
    demos = []
    for i in range(1, 4):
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
            "updated_at": datetime.now(timezone.utc)
        }
        bus_status_col.update_one({"bus_id": bus_id}, {"$set": doc}, upsert=True)
        d = dict(doc)
        d["updated_at"] = doc["updated_at"].isoformat()
        demos.append(d)
    return demos


# --- Health ---
@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "GoBus API"}


# --- Socket.IO Events ---
@sio.event
async def connect(sid, environ):
    print(f"Client connected: {sid}")


@sio.event
async def disconnect(sid):
    print(f"Client disconnected: {sid}")


@sio.on("location_update")
async def handle_location_update(sid, data):
    bus_id = data.get("bus_id", f"client_{sid}")
    lat = data.get("lat")
    lng = data.get("lng")
    if lat is None or lng is None:
        return
    doc = {
        "bus_id": bus_id,
        "lat": float(lat),
        "lng": float(lng),
        "speed": float(data.get("speed", 0)),
        "status": data.get("status", "on_time"),
        "route": data.get("route", ""),
        "next_stop": data.get("next_stop", ""),
        "updated_at": datetime.now(timezone.utc)
    }
    bus_status_col.update_one({"bus_id": bus_id}, {"$set": doc}, upsert=True)
    emit_doc = dict(doc)
    emit_doc["updated_at"] = emit_doc["updated_at"].isoformat()
    await sio.emit("live_location", emit_doc)


# Mount socket app
app = socket_app
