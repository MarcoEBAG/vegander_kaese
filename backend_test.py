#!/usr/bin/env python3
"""
Backend API Testing for Cheese Production Management App
Tests all CRUD operations, PDF exports, and statistics endpoints
"""

import requests
import sys
import json
from datetime import datetime

class CheeseAPITester:
    def __init__(self, base_url="https://odoo-recipes.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.sample_recipe_id = None
        self.sample_production_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, response_type='json'):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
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
                
                if response_type == 'json' and response.content:
                    try:
                        return success, response.json()
                    except:
                        return success, {}
                else:
                    return success, response.content
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                if response.content:
                    print(f"   Response: {response.text[:200]}...")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        return self.run_test("API Root", "GET", "", 200)

    def test_stats_endpoint(self):
        """Test dashboard statistics endpoint"""
        success, response = self.run_test("Dashboard Stats", "GET", "stats", 200)
        if success:
            required_fields = ['recipe_count', 'production_count', 'in_progress', 'completed', 'recent_productions']
            for field in required_fields:
                if field not in response:
                    print(f"❌ Missing field in stats: {field}")
                    return False
            print(f"   Stats: {response['recipe_count']} recipes, {response['production_count']} productions")
        return success

    def test_create_sample_recipe(self):
        """Create a sample recipe for testing"""
        recipe_data = {
            "name": "Mandel-Koji-Camembert",
            "description": "Ein cremiger Camembert aus Mandeln mit Koji-Fermentation",
            "base_amount": 200,
            "base_ingredient": "Mandeln",
            "ingredients": [
                {"name": "Mandeln", "amount": 200, "unit": "g", "notes": "Über Nacht einweichen"},
                {"name": "Wasser", "amount": 400, "unit": "ml", "notes": "Gefiltert"},
                {"name": "Koji-Sporen", "amount": 2, "unit": "g", "notes": "Aspergillus oryzae"},
                {"name": "Salz", "amount": 5, "unit": "g", "notes": "Meersalz"}
            ],
            "steps": [
                {
                    "step_number": 1,
                    "description": "Mandeln 12-24 Stunden in Wasser einweichen",
                    "temperature": "Raumtemperatur",
                    "duration": "12-24h"
                },
                {
                    "step_number": 2,
                    "description": "Mandeln abspülen und mit frischem Wasser pürieren",
                    "temperature": "Raumtemperatur",
                    "duration": "5 min"
                },
                {
                    "step_number": 3,
                    "description": "Mandelmilch durch Nussmilchbeutel abseihen",
                    "temperature": "Raumtemperatur",
                    "duration": "10 min"
                },
                {
                    "step_number": 4,
                    "description": "Koji-Sporen einrühren und in Form gießen",
                    "temperature": "28-30°C",
                    "humidity": "80-85%",
                    "duration": "2 min"
                }
            ],
            "notes": "Wichtig: Saubere Arbeitsweise für erfolgreiche Fermentation",
            "fermentation_temp": "28-30°C",
            "fermentation_humidity": "80-85%",
            "ripening_days": 14
        }
        
        success, response = self.run_test("Create Sample Recipe", "POST", "recipes", 200, recipe_data)
        if success and 'id' in response:
            self.sample_recipe_id = response['id']
            print(f"   Created recipe with ID: {self.sample_recipe_id}")
        return success

    def test_get_recipes(self):
        """Test getting all recipes"""
        success, response = self.run_test("Get All Recipes", "GET", "recipes", 200)
        if success:
            print(f"   Found {len(response)} recipes")
            if len(response) > 0:
                print(f"   First recipe: {response[0].get('name', 'Unknown')}")
                # If we don't have a sample recipe ID, use the first one
                if not self.sample_recipe_id:
                    for recipe in response:
                        if 'Mandel-Koji-Camembert' in recipe.get('name', ''):
                            self.sample_recipe_id = recipe['id']
                            print(f"   Using existing recipe ID: {self.sample_recipe_id}")
                            break
        return success

    def test_get_recipe_detail(self):
        """Test getting specific recipe details"""
        if not self.sample_recipe_id:
            print("❌ No sample recipe ID available")
            return False
        
        success, response = self.run_test(
            "Get Recipe Detail", 
            "GET", 
            f"recipes/{self.sample_recipe_id}", 
            200
        )
        if success:
            print(f"   Recipe name: {response.get('name', 'Unknown')}")
            print(f"   Ingredients: {len(response.get('ingredients', []))}")
            print(f"   Steps: {len(response.get('steps', []))}")
        return success

    def test_recipe_scaling(self):
        """Test recipe scaling endpoint"""
        if not self.sample_recipe_id:
            print("❌ No sample recipe ID available")
            return False
        
        target_amount = 400  # Scale to 400g
        success, response = self.run_test(
            "Recipe Scaling", 
            "GET", 
            f"recipes/{self.sample_recipe_id}/scale?target_amount={target_amount}", 
            200
        )
        if success:
            print(f"   Scaled to {response.get('target_amount')}g")
            print(f"   Ratio: {response.get('ratio')}x")
            print(f"   Scaled ingredients: {len(response.get('ingredients', []))}")
        return success

    def test_create_production(self):
        """Test creating a production"""
        if not self.sample_recipe_id:
            print("❌ No sample recipe ID available")
            return False
        
        production_data = {
            "recipe_id": self.sample_recipe_id,
            "recipe_name": "Mandel-Koji-Camembert",
            "target_amount": 300,
            "notes": "Test-Produktion für API-Testing"
        }
        
        success, response = self.run_test("Create Production", "POST", "productions", 200, production_data)
        if success and 'id' in response:
            self.sample_production_id = response['id']
            print(f"   Created production with ID: {self.sample_production_id}")
            print(f"   Scaled ingredients: {len(response.get('ingredients', []))}")
        return success

    def test_get_productions(self):
        """Test getting all productions"""
        success, response = self.run_test("Get All Productions", "GET", "productions", 200)
        if success:
            print(f"   Found {len(response)} productions")
            if len(response) > 0:
                print(f"   First production: {response[0].get('recipe_name', 'Unknown')}")
        return success

    def test_get_production_detail(self):
        """Test getting specific production details"""
        if not self.sample_production_id:
            print("❌ No sample production ID available")
            return False
        
        success, response = self.run_test(
            "Get Production Detail", 
            "GET", 
            f"productions/{self.sample_production_id}", 
            200
        )
        if success:
            print(f"   Production recipe: {response.get('recipe_name', 'Unknown')}")
            print(f"   Target amount: {response.get('target_amount')}g")
            print(f"   Status: {response.get('status', 'Unknown')}")
            print(f"   Log entries: {len(response.get('log_entries', []))}")
        return success

    def test_add_log_entry(self):
        """Test adding a log entry to production"""
        if not self.sample_production_id:
            print("❌ No sample production ID available")
            return False
        
        log_data = {
            "step_number": 1,
            "step_description": "Mandeln eingeweicht",
            "date": datetime.now().strftime("%Y-%m-%d"),
            "start_time": "09:00",
            "end_time": "09:30",
            "temperature": 22.5,
            "humidity": 65.0,
            "notes": "Mandeln waren sehr frisch",
            "completed": True
        }
        
        success, response = self.run_test(
            "Add Log Entry", 
            "POST", 
            f"productions/{self.sample_production_id}/logs", 
            200, 
            log_data
        )
        if success:
            print(f"   Added log entry for step {response.get('step_number')}")
        return success

    def test_update_production_status(self):
        """Test updating production status"""
        if not self.sample_production_id:
            print("❌ No sample production ID available")
            return False
        
        success, response = self.run_test(
            "Update Production Status", 
            "PUT", 
            f"productions/{self.sample_production_id}/status?status=completed", 
            200
        )
        return success

    def test_recipe_pdf_export(self):
        """Test recipe PDF export"""
        if not self.sample_recipe_id:
            print("❌ No sample recipe ID available")
            return False
        
        success, response = self.run_test(
            "Recipe PDF Export", 
            "GET", 
            f"recipes/{self.sample_recipe_id}/pdf", 
            200,
            response_type='binary'
        )
        if success:
            print(f"   PDF size: {len(response)} bytes")
        return success

    def test_production_pdf_export(self):
        """Test production PDF export"""
        if not self.sample_production_id:
            print("❌ No sample production ID available")
            return False
        
        success, response = self.run_test(
            "Production PDF Export", 
            "GET", 
            f"productions/{self.sample_production_id}/pdf", 
            200,
            response_type='binary'
        )
        if success:
            print(f"   PDF size: {len(response)} bytes")
        return success

    def cleanup(self):
        """Clean up test data"""
        print("\n🧹 Cleaning up test data...")
        
        if self.sample_production_id:
            self.run_test("Delete Test Production", "DELETE", f"productions/{self.sample_production_id}", 200)
        
        if self.sample_recipe_id:
            self.run_test("Delete Test Recipe", "DELETE", f"recipes/{self.sample_recipe_id}", 200)

def main():
    print("🧀 Starting Cheese Production Management API Tests")
    print("=" * 60)
    
    tester = CheeseAPITester()
    
    # Test sequence
    tests = [
        tester.test_root_endpoint,
        tester.test_stats_endpoint,
        tester.test_create_sample_recipe,
        tester.test_get_recipes,
        tester.test_get_recipe_detail,
        tester.test_recipe_scaling,
        tester.test_create_production,
        tester.test_get_productions,
        tester.test_get_production_detail,
        tester.test_add_log_entry,
        tester.test_update_production_status,
        tester.test_recipe_pdf_export,
        tester.test_production_pdf_export,
    ]
    
    # Run all tests
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
    
    # Cleanup
    tester.cleanup()
    
    # Print results
    print("\n" + "=" * 60)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"❌ {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())