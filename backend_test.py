#!/usr/bin/env python3
"""
HIDROCONTA Backend Testing Suite
Tests for order tracking endpoints with new fields
"""

import requests
import json
import sys
from typing import Dict, Any, List
import time

# Configuration
BASE_URL = "https://production-hub-39.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"

# Test credentials
TEST_CREDENTIALS = {
    "username": "admin",
    "password": "admin123"
}

class HidrocontaBackendTester:
    def __init__(self):
        self.session = requests.Session()
        self.auth_token = None
        self.test_results = []
        
    def log_test(self, test_name: str, success: bool, message: str, details: Dict = None):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "details": details or {}
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        if details and not success:
            print(f"   Details: {json.dumps(details, indent=2)}")
    
    def authenticate(self) -> bool:
        """Authenticate with the API"""
        try:
            print(f"\n🔐 Authenticating with {API_BASE}/auth/login...")
            response = self.session.post(
                f"{API_BASE}/auth/login",
                json=TEST_CREDENTIALS,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    self.auth_token = data["data"]["access_token"]
                    self.session.headers.update({
                        "Authorization": f"Bearer {self.auth_token}"
                    })
                    user_info = data["data"]["user"]
                    self.log_test(
                        "Authentication", 
                        True, 
                        f"Successfully authenticated as {user_info['full_name']} ({user_info['role']})"
                    )
                    return True
                else:
                    self.log_test("Authentication", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Authentication", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_test("Authentication", False, f"Exception: {str(e)}")
            return False
    
    def test_kpis_endpoint(self) -> bool:
        """Test KPIs endpoint still works"""
        try:
            print(f"\n📊 Testing KPIs endpoint...")
            response = self.session.get(f"{API_BASE}/kpis", timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    kpi_data = data["data"]
                    required_sections = ["overview", "performance", "trends"]
                    
                    missing_sections = [s for s in required_sections if s not in kpi_data]
                    if missing_sections:
                        self.log_test(
                            "KPIs Endpoint", 
                            False, 
                            f"Missing sections: {missing_sections}",
                            {"response": kpi_data}
                        )
                        return False
                    
                    # Check overview metrics
                    overview = kpi_data["overview"]
                    required_metrics = [
                        "total_articles", "total_stock_value", "active_warehouses",
                        "pending_sales_orders", "pending_purchase_orders", "manufacturing_in_progress"
                    ]
                    
                    missing_metrics = [m for m in required_metrics if m not in overview]
                    if missing_metrics:
                        self.log_test(
                            "KPIs Endpoint", 
                            False, 
                            f"Missing overview metrics: {missing_metrics}",
                            {"overview": overview}
                        )
                        return False
                    
                    self.log_test(
                        "KPIs Endpoint", 
                        True, 
                        f"KPIs working correctly - {overview['total_articles']} articles, {overview['active_warehouses']} warehouses"
                    )
                    return True
                else:
                    self.log_test("KPIs Endpoint", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "KPIs Endpoint", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_test("KPIs Endpoint", False, f"Exception: {str(e)}")
            return False
    
    def get_sample_orders(self) -> List[str]:
        """Get sample order IDs for testing"""
        try:
            print(f"\n📋 Getting sample orders...")
            response = self.session.get(f"{API_BASE}/orders_list", timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    orders = data["data"]["orders"]
                    order_ids = [order["order_id"] for order in orders[:5]]  # Get first 5 orders
                    print(f"   Found {len(orders)} orders, testing with: {order_ids}")
                    return order_ids
                else:
                    print(f"   Failed to get orders: Invalid response format")
                    return []
            else:
                print(f"   Failed to get orders: HTTP {response.status_code}")
                return []
                
        except Exception as e:
            print(f"   Failed to get orders: {str(e)}")
            return []
    
    def test_order_tracking_endpoint(self, order_id: str) -> bool:
        """Test order tracking endpoint with new fields"""
        try:
            print(f"\n🔍 Testing order tracking for {order_id}...")
            response = self.session.get(f"{API_BASE}/order_tracking/{order_id}", timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    tracking_data = data["data"]
                    
                    # Test 1: Check new order-level fields
                    required_order_fields = [
                        "tipo_pedido", "nombre_empresa", "comercial_nombre", "comercial_apellido"
                    ]
                    
                    missing_order_fields = []
                    for field in required_order_fields:
                        if field not in tracking_data:
                            missing_order_fields.append(field)
                    
                    if missing_order_fields:
                        self.log_test(
                            f"Order Tracking {order_id} - Order Fields", 
                            False, 
                            f"Missing order fields: {missing_order_fields}",
                            {"available_fields": list(tracking_data.keys())}
                        )
                        return False
                    
                    # Validate field values
                    tipo_pedido = tracking_data.get("tipo_pedido")
                    if tipo_pedido not in ["obra", "dia/dia"]:
                        self.log_test(
                            f"Order Tracking {order_id} - Order Fields", 
                            False, 
                            f"Invalid tipo_pedido value: {tipo_pedido}",
                            {"tipo_pedido": tipo_pedido}
                        )
                        return False
                    
                    self.log_test(
                        f"Order Tracking {order_id} - Order Fields", 
                        True, 
                        f"Order fields OK - tipo_pedido: {tipo_pedido}, empresa: {tracking_data['nombre_empresa']}, comercial: {tracking_data['comercial_nombre']} {tracking_data['comercial_apellido']}"
                    )
                    
                    # Test 2: Check line-level category fields
                    if "lines" not in tracking_data:
                        self.log_test(
                            f"Order Tracking {order_id} - Lines", 
                            False, 
                            "No lines found in tracking data"
                        )
                        return False
                    
                    lines = tracking_data["lines"]
                    if not lines:
                        self.log_test(
                            f"Order Tracking {order_id} - Lines", 
                            False, 
                            "Empty lines array"
                        )
                        return False
                    
                    # Check category fields in lines
                    required_line_fields = ["categoria_a1", "categoria_a2", "categoria_a3"]
                    lines_with_categories = 0
                    
                    for line in lines:
                        has_all_categories = all(field in line for field in required_line_fields)
                        if has_all_categories:
                            lines_with_categories += 1
                            # Validate category values are not None
                            categories = {
                                field: line[field] for field in required_line_fields
                            }
                            none_categories = [k for k, v in categories.items() if v is None]
                            if none_categories:
                                self.log_test(
                                    f"Order Tracking {order_id} - Line Categories", 
                                    False, 
                                    f"Line {line['line_number']} has null categories: {none_categories}",
                                    {"line_categories": categories}
                                )
                                return False
                    
                    if lines_with_categories == 0:
                        self.log_test(
                            f"Order Tracking {order_id} - Line Categories", 
                            False, 
                            "No lines have category fields",
                            {"sample_line_fields": list(lines[0].keys()) if lines else []}
                        )
                        return False
                    
                    self.log_test(
                        f"Order Tracking {order_id} - Line Categories", 
                        True, 
                        f"{lines_with_categories}/{len(lines)} lines have category fields"
                    )
                    
                    # Test 3: Check overall structure
                    required_structure_fields = [
                        "order_id", "customer_name", "order_date", "delivery_date",
                        "overall_status", "completion_percentage", "total_lines",
                        "lines", "shipments", "history"
                    ]
                    
                    missing_structure = [f for f in required_structure_fields if f not in tracking_data]
                    if missing_structure:
                        self.log_test(
                            f"Order Tracking {order_id} - Structure", 
                            False, 
                            f"Missing structure fields: {missing_structure}"
                        )
                        return False
                    
                    self.log_test(
                        f"Order Tracking {order_id} - Structure", 
                        True, 
                        f"Complete structure - {tracking_data['total_lines']} lines, {tracking_data['completion_percentage']}% complete"
                    )
                    
                    return True
                    
                else:
                    self.log_test(
                        f"Order Tracking {order_id}", 
                        False, 
                        "Invalid response format", 
                        data
                    )
                    return False
            else:
                self.log_test(
                    f"Order Tracking {order_id}", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_test(f"Order Tracking {order_id}", False, f"Exception: {str(e)}")
            return False
    
    def test_mock_data_generation(self) -> bool:
        """Test that mock data is generated correctly with new fields"""
        try:
            print(f"\n🏭 Testing mock data generation...")
            
            # Get a sample order to check data structure
            sample_orders = self.get_sample_orders()
            if not sample_orders:
                self.log_test("Mock Data Generation", False, "Could not get sample orders")
                return False
            
            # Test multiple orders to ensure consistency
            orders_tested = 0
            orders_with_correct_data = 0
            
            for order_id in sample_orders[:3]:  # Test first 3 orders
                response = self.session.get(f"{API_BASE}/order_tracking/{order_id}", timeout=30)
                
                if response.status_code == 200:
                    data = response.json()
                    if data.get("success") and "data" in data:
                        tracking_data = data["data"]
                        orders_tested += 1
                        
                        # Check if order has all required new fields
                        has_tipo_pedido = "tipo_pedido" in tracking_data and tracking_data["tipo_pedido"] in ["obra", "dia/dia"]
                        has_empresa = "nombre_empresa" in tracking_data and tracking_data["nombre_empresa"]
                        has_comercial = ("comercial_nombre" in tracking_data and 
                                       "comercial_apellido" in tracking_data and
                                       tracking_data["comercial_nombre"] and 
                                       tracking_data["comercial_apellido"])
                        
                        # Check if lines have categories
                        lines_with_categories = 0
                        if "lines" in tracking_data:
                            for line in tracking_data["lines"]:
                                if (line.get("categoria_a1") and 
                                    line.get("categoria_a2") and 
                                    line.get("categoria_a3")):
                                    lines_with_categories += 1
                        
                        has_line_categories = lines_with_categories > 0
                        
                        if has_tipo_pedido and has_empresa and has_comercial and has_line_categories:
                            orders_with_correct_data += 1
            
            if orders_tested == 0:
                self.log_test("Mock Data Generation", False, "No orders could be tested")
                return False
            
            success_rate = (orders_with_correct_data / orders_tested) * 100
            
            if success_rate >= 100:
                self.log_test(
                    "Mock Data Generation", 
                    True, 
                    f"All {orders_tested} tested orders have correct new fields ({success_rate:.1f}%)"
                )
                return True
            elif success_rate >= 80:
                self.log_test(
                    "Mock Data Generation", 
                    True, 
                    f"Most orders have correct data ({orders_with_correct_data}/{orders_tested}, {success_rate:.1f}%)"
                )
                return True
            else:
                self.log_test(
                    "Mock Data Generation", 
                    False, 
                    f"Too many orders missing new fields ({orders_with_correct_data}/{orders_tested}, {success_rate:.1f}%)"
                )
                return False
                
        except Exception as e:
            self.log_test("Mock Data Generation", False, f"Exception: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all backend tests"""
        print("=" * 60)
        print("🧪 HIDROCONTA Backend Testing Suite")
        print("=" * 60)
        
        # Step 1: Authentication
        if not self.authenticate():
            print("\n❌ Authentication failed - cannot continue with tests")
            return False
        
        # Step 2: Test KPIs endpoint (baseline functionality)
        kpis_ok = self.test_kpis_endpoint()
        
        # Step 3: Test mock data generation
        mock_data_ok = self.test_mock_data_generation()
        
        # Step 4: Test order tracking with multiple orders
        sample_orders = self.get_sample_orders()
        if not sample_orders:
            print("\n❌ Could not get sample orders for testing")
            return False
        
        tracking_tests_passed = 0
        tracking_tests_total = min(len(sample_orders), 5)  # Test up to 5 orders
        
        for order_id in sample_orders[:tracking_tests_total]:
            if self.test_order_tracking_endpoint(order_id):
                tracking_tests_passed += 1
            time.sleep(0.5)  # Small delay between requests
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for r in self.test_results if r["success"])
        
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {passed_tests}")
        print(f"Failed: {total_tests - passed_tests}")
        print(f"Success Rate: {(passed_tests/total_tests)*100:.1f}%")
        
        print(f"\nKey Results:")
        print(f"  🔐 Authentication: {'✅' if self.auth_token else '❌'}")
        print(f"  📊 KPIs Endpoint: {'✅' if kpis_ok else '❌'}")
        print(f"  🏭 Mock Data: {'✅' if mock_data_ok else '❌'}")
        print(f"  🔍 Order Tracking: {tracking_tests_passed}/{tracking_tests_total} orders")
        
        # Show failed tests
        failed_tests = [r for r in self.test_results if not r["success"]]
        if failed_tests:
            print(f"\n❌ Failed Tests:")
            for test in failed_tests:
                print(f"  - {test['test']}: {test['message']}")
        
        return passed_tests == total_tests


def main():
    """Main test execution"""
    tester = HidrocontaBackendTester()
    success = tester.run_all_tests()
    
    if success:
        print(f"\n🎉 All tests passed successfully!")
        sys.exit(0)
    else:
        print(f"\n⚠️  Some tests failed - check details above")
        sys.exit(1)


if __name__ == "__main__":
    main()