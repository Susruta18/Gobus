#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class GoBusAPITester:
    def __init__(self, base_url="https://1f63d877-7b8e-4f43-9c01-e56bb35035e4.preview.emergentagent.com"):
        self.base_url = base_url
        self.user_token = None
        self.conductor_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.booking_id = None
        self.generated_otp = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, token_type='user'):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        
        # Prepare headers
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)
            
        # Add authentication token
        if token_type == 'user' and self.user_token:
            test_headers['Authorization'] = f'Bearer {self.user_token}'
        elif token_type == 'conductor' and self.conductor_token:
            test_headers['Authorization'] = f'Bearer {self.conductor_token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Response: {response.text[:200]}")
                return False, {}

        except requests.exceptions.RequestException as e:
            print(f"❌ Failed - Network Error: {str(e)}")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test health endpoint"""
        success, response = self.run_test("Health Check", "GET", "health", 200)
        if success:
            print(f"   Service: {response.get('service', 'Unknown')}")
        return success

    def test_user_registration(self):
        """Test user registration"""
        test_email = f"testuser_{datetime.now().strftime('%H%M%S')}@example.com"
        register_data = {
            "first_name": "Test",
            "last_name": "User",
            "email": test_email,
            "phone": "9876543210",
            "password": "testpass123"
        }
        
        success, response = self.run_test("User Registration", "POST", "auth/register", 200, register_data, token_type=None)
        if success and 'token' in response:
            self.user_token = response['token']
            print(f"   Registered user: {test_email}")
        return success

    def test_user_login(self):
        """Test existing user login"""
        login_data = {
            "email": "test@example.com",
            "password": "password123"
        }
        
        success, response = self.run_test("User Login", "POST", "auth/login", 200, login_data, token_type=None)
        if success and 'token' in response:
            self.user_token = response['token']
            print(f"   Logged in as: {response.get('user', {}).get('email', 'Unknown')}")
        return success

    def test_get_user_profile(self):
        """Test getting current user profile"""
        success, response = self.run_test("Get User Profile", "GET", "auth/me", 200)
        if success:
            print(f"   User: {response.get('first_name', '')} {response.get('last_name', '')} ({response.get('email', '')})")
        return success

    def test_update_profile(self):
        """Test updating user profile"""
        update_data = {
            "address": "Test Address",
            "city": "Test City",
            "state": "Test State"
        }
        
        success, response = self.run_test("Update Profile", "PUT", "profile", 200, update_data)
        if success:
            print(f"   Updated profile for: {response.get('email', 'Unknown')}")
        return success

    def test_get_buses(self):
        """Test getting bus listings"""
        success, response = self.run_test("Get Buses", "GET", "buses", 200)
        if success and isinstance(response, list):
            print(f"   Found {len(response)} buses")
            if len(response) > 0:
                print(f"   Sample bus: {response[0].get('route_name', 'Unknown route')}")
        return success

    def test_get_single_bus(self):
        """Test getting a specific bus"""
        # First get buses to get a valid bus ID
        buses_success, buses_response = self.run_test("Get Buses for Single Test", "GET", "buses", 200)
        if buses_success and isinstance(buses_response, list) and len(buses_response) > 0:
            bus_id = buses_response[0].get('id')
            success, response = self.run_test("Get Single Bus", "GET", f"buses/{bus_id}", 200)
            if success:
                print(f"   Bus details: {response.get('route_name', 'Unknown')}")
            return success
        return False

    def test_create_booking(self):
        """Test creating a bus booking"""
        # Get a bus for booking
        buses_success, buses_response = self.run_test("Get Buses for Booking", "GET", "buses", 200)
        if not buses_success or not buses_response:
            return False
            
        bus = buses_response[0]
        booking_data = {
            "bus_id": bus.get('id', 'BUS-001'),
            "seats": "S1,S2",
            "journey_date": datetime.now().strftime('%Y-%m-%d'),
            "source": bus.get('source', 'Kolkata'),
            "destination": bus.get('destination', 'Howrah'),
            "first_name": "Test",
            "last_name": "Passenger",
            "phone": "9876543210",
            "email": "test@example.com"
        }
        
        success, response = self.run_test("Create Booking", "POST", "bookings", 200, booking_data)
        if success and 'booking_id' in response:
            self.booking_id = response['booking_id']
            print(f"   Booking ID: {self.booking_id}")
        return success

    def test_process_payment(self):
        """Test payment processing"""
        if not self.booking_id:
            print("❌ No booking ID available for payment test")
            return False
            
        payment_data = {
            "booking_id": self.booking_id,
            "payment_method": "mock"
        }
        
        success, response = self.run_test("Process Payment", "POST", f"bookings/{self.booking_id}/pay", 200, payment_data)
        if success and 'otp' in response:
            self.generated_otp = response['otp']
            print(f"   Generated OTP: {self.generated_otp}")
        return success

    def test_get_bookings(self):
        """Test getting user bookings"""
        success, response = self.run_test("Get User Bookings", "GET", "bookings", 200)
        if success and isinstance(response, list):
            print(f"   Found {len(response)} bookings")
        return success

    def test_conductor_login(self):
        """Test conductor login"""
        conductor_data = {
            "username": "COND101",
            "password": "1234"
        }
        
        success, response = self.run_test("Conductor Login", "POST", "conductor/login", 200, conductor_data, token_type=None)
        if success and 'token' in response:
            self.conductor_token = response['token']
            print(f"   Conductor logged in: {response.get('conductor', {}).get('username', 'Unknown')}")
        return success

    def test_conductor_verify_otp(self):
        """Test conductor OTP verification"""
        if not self.generated_otp:
            print("❌ No OTP available for verification test")
            return False
            
        otp_data = {
            "otp": self.generated_otp
        }
        
        success, response = self.run_test("Conductor Verify OTP", "POST", "conductor/verify-otp", 200, otp_data, token_type='conductor')
        if success:
            print(f"   OTP verification result: {response.get('message', 'Success')}")
        return success

    def test_bus_status_operations(self):
        """Test bus status and tracking"""
        # Test getting bus status
        success1, response1 = self.run_test("Get Bus Status", "GET", "bus-status", 200, token_type=None)
        
        # Test seeding demo buses
        success2, response2 = self.run_test("Seed Demo Buses", "POST", "seed-demo-buses", 200, token_type=None)
        
        # Test updating bus status
        status_data = {
            "bus_id": "TEST-BUS-001",
            "lat": 22.5726,
            "lng": 88.3639,
            "speed": 25.0,
            "status": "on_time",
            "route": "Test Route",
            "next_stop": "Test Stop"
        }
        
        success3, response3 = self.run_test("Update Bus Status", "POST", "bus-status", 200, status_data, token_type=None)
        
        return success1 and success2 and success3

    def run_all_tests(self):
        """Run all API tests in sequence"""
        print("🚀 Starting GoBus API Testing...")
        print(f"📡 Testing against: {self.base_url}")
        
        # Core API tests
        test_results = []
        
        # Basic health check
        test_results.append(self.test_health_check())
        
        # User registration and authentication
        test_results.append(self.test_user_registration())
        test_results.append(self.test_user_login())
        test_results.append(self.test_get_user_profile())
        test_results.append(self.test_update_profile())
        
        # Bus operations
        test_results.append(self.test_get_buses())
        test_results.append(self.test_get_single_bus())
        
        # Booking flow
        test_results.append(self.test_create_booking())
        test_results.append(self.test_process_payment())
        test_results.append(self.test_get_bookings())
        
        # Conductor operations
        test_results.append(self.test_conductor_login())
        test_results.append(self.test_conductor_verify_otp())
        
        # Bus tracking
        test_results.append(self.test_bus_status_operations())
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"   Tests Run: {self.tests_run}")
        print(f"   Tests Passed: {self.tests_passed}")
        print(f"   Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"   Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("⚠️  Some tests failed!")
            return 1

def main():
    tester = GoBusAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())