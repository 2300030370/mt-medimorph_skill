import requests
import sys
import json
from datetime import datetime, timedelta

class MediMorphAPITester:
    def __init__(self, base_url="https://medimorph.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.kitchen_token = None
        self.resident_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_residents = []
        self.created_inventory = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration for all roles"""
        print("\n=== TESTING USER REGISTRATION ===")
        
        # Test admin registration
        admin_data = {
            "email": "admin@medimorph.com",
            "name": "Admin User",
            "password": "Admin123!",
            "role": "admin"
        }
        success, response = self.run_test("Admin Registration", "POST", "auth/register", 200, admin_data)
        if success and 'token' in response:
            self.admin_token = response['token']
            print(f"   Admin token obtained: {self.admin_token[:20]}...")
        
        # Test kitchen staff registration
        kitchen_data = {
            "email": "chef@medimorph.com",
            "name": "Chef User",
            "password": "Chef123!",
            "role": "kitchen_staff"
        }
        success, response = self.run_test("Kitchen Staff Registration", "POST", "auth/register", 200, kitchen_data)
        if success and 'token' in response:
            self.kitchen_token = response['token']
            print(f"   Kitchen token obtained: {self.kitchen_token[:20]}...")
        
        # Test resident registration
        resident_data = {
            "email": "resident@medimorph.com",
            "name": "Resident User",
            "password": "Resident123!",
            "role": "resident"
        }
        success, response = self.run_test("Resident Registration", "POST", "auth/register", 200, resident_data)
        if success and 'token' in response:
            self.resident_token = response['token']
            print(f"   Resident token obtained: {self.resident_token[:20]}...")

    def test_user_login(self):
        """Test user login"""
        print("\n=== TESTING USER LOGIN ===")
        
        # Test admin login
        login_data = {"email": "admin@medimorph.com", "password": "Admin123!"}
        success, response = self.run_test("Admin Login", "POST", "auth/login", 200, login_data)
        if success and 'token' in response:
            self.admin_token = response['token']
        
        # Test invalid credentials
        invalid_data = {"email": "admin@medimorph.com", "password": "wrongpassword"}
        self.run_test("Invalid Login", "POST", "auth/login", 401, invalid_data)

    def test_auth_me(self):
        """Test getting current user info"""
        print("\n=== TESTING AUTH/ME ENDPOINT ===")
        
        if self.admin_token:
            self.run_test("Get Admin Profile", "GET", "auth/me", 200, token=self.admin_token)
        
        if self.kitchen_token:
            self.run_test("Get Kitchen Profile", "GET", "auth/me", 200, token=self.kitchen_token)
        
        if self.resident_token:
            self.run_test("Get Resident Profile", "GET", "auth/me", 200, token=self.resident_token)

    def test_residents_crud(self):
        """Test residents CRUD operations"""
        print("\n=== TESTING RESIDENTS CRUD ===")
        
        if not self.admin_token:
            print("❌ No admin token available for residents testing")
            return
        
        # Create residents
        residents_data = [
            {
                "name": "John Doe",
                "age": 75,
                "room_number": "101",
                "preferences": ["chicken", "vegetables"],
                "dislikes": ["spicy food"],
                "allergies": ["nuts"],
                "dietary_restrictions": ["low sodium"],
                "medical_conditions": ["diabetes"]
            },
            {
                "name": "Jane Smith",
                "age": 68,
                "room_number": "102",
                "preferences": ["fish", "fruits"],
                "dislikes": ["red meat"],
                "allergies": ["shellfish"],
                "dietary_restrictions": ["vegetarian"],
                "medical_conditions": ["hypertension"]
            },
            {
                "name": "Bob Wilson",
                "age": 82,
                "room_number": "103",
                "preferences": ["pasta", "soup"],
                "dislikes": ["cold food"],
                "allergies": [],
                "dietary_restrictions": ["soft foods"],
                "medical_conditions": ["dysphagia"]
            }
        ]
        
        for resident_data in residents_data:
            success, response = self.run_test(
                f"Create Resident {resident_data['name']}", 
                "POST", 
                "residents", 
                200, 
                resident_data, 
                self.admin_token
            )
            if success and 'id' in response:
                self.created_residents.append(response['id'])
        
        # Get all residents
        self.run_test("Get All Residents", "GET", "residents", 200, token=self.admin_token)
        
        # Get specific resident
        if self.created_residents:
            resident_id = self.created_residents[0]
            self.run_test("Get Specific Resident", "GET", f"residents/{resident_id}", 200, token=self.admin_token)
            
            # Update resident
            update_data = {"age": 76, "preferences": ["chicken", "vegetables", "rice"]}
            self.run_test("Update Resident", "PUT", f"residents/{resident_id}", 200, update_data, self.admin_token)

    def test_inventory_crud(self):
        """Test inventory CRUD operations"""
        print("\n=== TESTING INVENTORY CRUD ===")
        
        if not self.admin_token:
            print("❌ No admin token available for inventory testing")
            return
        
        # Create inventory items
        inventory_data = [
            {
                "name": "Chicken Breast",
                "quantity": 50.0,
                "unit": "lbs",
                "category": "Protein",
                "min_quantity": 10.0,
                "expiry_date": "2025-02-15"
            },
            {
                "name": "Rice",
                "quantity": 25.0,
                "unit": "lbs",
                "category": "Grains",
                "min_quantity": 5.0
            },
            {
                "name": "Carrots",
                "quantity": 3.0,  # Low stock to test alerts
                "unit": "lbs",
                "category": "Vegetables",
                "min_quantity": 5.0
            },
            {
                "name": "Milk",
                "quantity": 0.0,  # Out of stock to test critical alerts
                "unit": "gallons",
                "category": "Dairy",
                "min_quantity": 2.0
            },
            {
                "name": "Bread",
                "quantity": 20.0,
                "unit": "loaves",
                "category": "Bakery",
                "min_quantity": 5.0
            }
        ]
        
        for item_data in inventory_data:
            success, response = self.run_test(
                f"Create Inventory {item_data['name']}", 
                "POST", 
                "inventory", 
                200, 
                item_data, 
                self.admin_token
            )
            if success and 'id' in response:
                self.created_inventory.append(response['id'])
        
        # Get all inventory
        self.run_test("Get All Inventory", "GET", "inventory", 200, token=self.admin_token)
        
        # Get inventory alerts
        success, response = self.run_test("Get Inventory Alerts", "GET", "inventory/alerts", 200, token=self.admin_token)
        if success:
            alerts = response.get('alerts', [])
            print(f"   Found {len(alerts)} low stock alerts")
            for alert in alerts:
                print(f"   - {alert['name']}: {alert['quantity']} {alert['unit']} (min: {alert['min_quantity']}) - {alert['severity']}")
        
        # Update inventory item
        if self.created_inventory:
            item_id = self.created_inventory[0]
            update_data = {"quantity": 45.0}
            self.run_test("Update Inventory Item", "PUT", f"inventory/{item_id}", 200, update_data, self.admin_token)

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        print("\n=== TESTING DASHBOARD STATS ===")
        
        if self.admin_token:
            success, response = self.run_test("Get Dashboard Stats", "GET", "dashboard/stats", 200, token=self.admin_token)
            if success:
                print(f"   Residents: {response.get('residents', 0)}")
                print(f"   Inventory Items: {response.get('inventory_items', 0)}")
                print(f"   Low Stock Alerts: {response.get('low_stock_alerts', 0)}")
                print(f"   Meal Plans Today: {response.get('meal_plans_today', 0)}")

    def test_meal_generation(self):
        """Test AI meal generation"""
        print("\n=== TESTING AI MEAL GENERATION ===")
        
        if not self.kitchen_token or not self.created_residents:
            print("❌ No kitchen token or residents available for meal generation testing")
            return
        
        # Generate meals for residents
        today = datetime.now().strftime("%Y-%m-%d")
        meal_request = {
            "resident_ids": self.created_residents[:2],  # Test with first 2 residents
            "meal_type": "lunch",
            "date": today
        }
        
        print("   Generating AI meals (this may take a few seconds)...")
        success, response = self.run_test("Generate AI Meals", "POST", "meals/generate", 200, meal_request, self.kitchen_token)
        if success:
            meal_plans = response.get('meal_plans', [])
            print(f"   Generated {len(meal_plans)} meal plans")
            for plan in meal_plans:
                print(f"   - {plan['resident_name']}: {plan['meals']['lunch']['name']}")

    def test_meal_plans(self):
        """Test meal plans retrieval"""
        print("\n=== TESTING MEAL PLANS RETRIEVAL ===")
        
        if self.admin_token:
            # Get all meal plans
            self.run_test("Get All Meal Plans (Admin)", "GET", "meal-plans", 200, token=self.admin_token)
            
            # Get meal plans for today
            today = datetime.now().strftime("%Y-%m-%d")
            self.run_test("Get Today's Meal Plans", "GET", f"meal-plans?date={today}", 200, token=self.admin_token)
        
        if self.resident_token:
            # Resident should only see their own meal plans
            self.run_test("Get Resident Meal Plans", "GET", "meal-plans", 200, token=self.resident_token)

    def test_role_based_access(self):
        """Test role-based access control"""
        print("\n=== TESTING ROLE-BASED ACCESS CONTROL ===")
        
        # Test resident trying to access admin endpoints
        if self.resident_token and self.created_residents:
            resident_id = self.created_residents[0]
            self.run_test("Resident Delete Resident (Should Fail)", "DELETE", f"residents/{resident_id}", 403, token=self.resident_token)
        
        # Test kitchen staff accessing inventory
        if self.kitchen_token:
            self.run_test("Kitchen Staff Get Inventory", "GET", "inventory", 200, token=self.kitchen_token)
            self.run_test("Kitchen Staff Get Alerts", "GET", "inventory/alerts", 200, token=self.kitchen_token)

    def cleanup(self):
        """Clean up created test data"""
        print("\n=== CLEANUP ===")
        
        if not self.admin_token:
            print("❌ No admin token for cleanup")
            return
        
        # Delete created residents
        for resident_id in self.created_residents:
            self.run_test(f"Delete Resident {resident_id}", "DELETE", f"residents/{resident_id}", 200, token=self.admin_token)
        
        # Delete created inventory items
        for item_id in self.created_inventory:
            self.run_test(f"Delete Inventory {item_id}", "DELETE", f"inventory/{item_id}", 200, token=self.admin_token)

def main():
    print("🏥 MediMorph Meal Tracker API Testing")
    print("=" * 50)
    
    tester = MediMorphAPITester()
    
    try:
        # Run all tests
        tester.test_user_registration()
        tester.test_user_login()
        tester.test_auth_me()
        tester.test_residents_crud()
        tester.test_inventory_crud()
        tester.test_dashboard_stats()
        tester.test_meal_generation()
        tester.test_meal_plans()
        tester.test_role_based_access()
        
        # Cleanup
        tester.cleanup()
        
    except KeyboardInterrupt:
        print("\n\n⚠️ Testing interrupted by user")
    except Exception as e:
        print(f"\n\n💥 Unexpected error: {str(e)}")
    
    # Print final results
    print(f"\n📊 FINAL RESULTS")
    print("=" * 50)
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Tests Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%" if tester.tests_run > 0 else "0%")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())