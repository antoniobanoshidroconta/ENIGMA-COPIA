#!/usr/bin/env python3
"""
Comprehensive CSV Analysis Test
Tests the CSV analysis endpoint with various scenarios
"""

import requests
import json

# Configuration
BASE_URL = "https://production-hub-39.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"

# Test credentials
TEST_CREDENTIALS = {
    "username": "admin",
    "password": "admin123"
}

def authenticate():
    """Authenticate with the API"""
    session = requests.Session()
    response = session.post(f"{API_BASE}/auth/login", json=TEST_CREDENTIALS, timeout=30)
    
    if response.status_code == 200:
        data = response.json()
        if data.get("success") and "data" in data:
            token = data["data"]["access_token"]
            session.headers.update({"Authorization": f"Bearer {token}"})
            return session
    return None

def test_comprehensive_csv():
    """Test comprehensive CSV analysis"""
    session = authenticate()
    if not session:
        print("❌ Authentication failed")
        return False
    
    print("🧪 Testing comprehensive CSV analysis...")
    
    # Create comprehensive CSV with mix of scenarios
    csv_content = """CodArticle,Quantity
ART0001,100
ART0002,50
ART0003,75
ART0004,200
ART0005,25
ART0010,150
ART0015,80
ART0020,300
NOEXISTE001,100
ART0025,45"""
    
    files = {'file': ('comprehensive_test.csv', csv_content, 'text/csv')}
    
    response = session.post(f"{API_BASE}/calculator/analyze_csv", files=files, timeout=30)
    
    if response.status_code == 200:
        data = response.json()
        if data.get("success") and "data" in data:
            analysis_data = data["data"]
            summary = analysis_data["summary"]
            results = analysis_data["results"]
            
            print(f"✅ Analysis completed successfully!")
            print(f"   📊 Summary:")
            print(f"      - Total items: {summary['total_items']}")
            print(f"      - Items sufficient: {summary['items_sufficient']}")
            print(f"      - Items with deficit: {summary['items_with_deficit']}")
            print(f"      - Items not found: {summary['items_not_found']}")
            
            print(f"\n   📋 Detailed Results:")
            for result in results:
                if result.get("Status") == "NOT_FOUND":
                    print(f"      ❌ {result['CodArticle']}: NOT FOUND")
                elif result.get("Status") == "DEFICIT":
                    print(f"      ⚠️  {result['CodArticle']}: DEFICIT of {result['Deficit']}")
                elif result.get("Status") == "SUFFICIENT":
                    print(f"      ✅ {result['CodArticle']}: SUFFICIENT (surplus: {result['Surplus']})")
                else:
                    print(f"      ℹ️  {result['CodArticle']}: {result.get('Status', 'UNKNOWN')}")
            
            # Validate calculations make sense
            calculation_errors = []
            for result in results:
                if result.get("Status") in ["SUFFICIENT", "DEFICIT"]:
                    expected_total = (result["CurrentStock"] + 
                                    result["IncomingPurchases"] - 
                                    result["ManufacturingConsumption"])
                    if abs(result["TotalAvailable"] - expected_total) > 0.01:
                        calculation_errors.append(f"{result['CodArticle']}: calculation mismatch")
            
            if calculation_errors:
                print(f"\n   ❌ Calculation errors found:")
                for error in calculation_errors:
                    print(f"      - {error}")
                return False
            else:
                print(f"\n   ✅ All calculations are correct!")
                return True
        else:
            print(f"❌ Invalid response format: {data}")
            return False
    else:
        print(f"❌ HTTP {response.status_code}: {response.text}")
        return False

if __name__ == "__main__":
    success = test_comprehensive_csv()
    if success:
        print(f"\n🎉 Comprehensive CSV test passed!")
    else:
        print(f"\n⚠️  Comprehensive CSV test failed!")