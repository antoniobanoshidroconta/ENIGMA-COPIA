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
    
    def test_csv_analysis_valid_basic(self) -> bool:
        """Test CSV analysis with valid basic data"""
        try:
            print(f"\n📊 Testing CSV analysis with valid basic data...")
            
            # Create valid CSV content with existing articles
            csv_content = """CodArticle,Quantity
ART0001,100
ART0002,50
ART0003,75
ART0004,200
ART0005,25"""
            
            # Prepare multipart form data
            files = {
                'file': ('test_materials.csv', csv_content, 'text/csv')
            }
            
            response = self.session.post(
                f"{API_BASE}/calculator/analyze_csv",
                files=files,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    analysis_data = data["data"]
                    
                    # Validate summary structure
                    if "summary" not in analysis_data:
                        self.log_test("CSV Analysis - Valid Basic", False, "Missing summary in response")
                        return False
                    
                    summary = analysis_data["summary"]
                    required_summary_fields = [
                        "total_items", "items_sufficient", "items_with_deficit", 
                        "items_not_found", "analysis_date"
                    ]
                    
                    missing_summary_fields = [f for f in required_summary_fields if f not in summary]
                    if missing_summary_fields:
                        self.log_test(
                            "CSV Analysis - Valid Basic", 
                            False, 
                            f"Missing summary fields: {missing_summary_fields}",
                            {"summary": summary}
                        )
                        return False
                    
                    # Validate results structure
                    if "results" not in analysis_data:
                        self.log_test("CSV Analysis - Valid Basic", False, "Missing results in response")
                        return False
                    
                    results = analysis_data["results"]
                    if len(results) != 5:
                        self.log_test(
                            "CSV Analysis - Valid Basic", 
                            False, 
                            f"Expected 5 results, got {len(results)}"
                        )
                        return False
                    
                    # Validate individual result structure
                    required_result_fields = [
                        "CodArticle", "Description", "RequestedQuantity", "CurrentStock",
                        "IncomingPurchases", "ManufacturingConsumption", "TotalAvailable",
                        "Deficit", "Surplus", "Status"
                    ]
                    
                    for result in results:
                        missing_fields = [f for f in required_result_fields if f not in result]
                        if missing_fields:
                            self.log_test(
                                "CSV Analysis - Valid Basic", 
                                False, 
                                f"Missing result fields in {result.get('CodArticle', 'unknown')}: {missing_fields}",
                                {"result": result}
                            )
                            return False
                        
                        # Validate status values
                        if result["Status"] not in ["SUFFICIENT", "DEFICIT"]:
                            self.log_test(
                                "CSV Analysis - Valid Basic", 
                                False, 
                                f"Invalid status '{result['Status']}' for {result['CodArticle']}"
                            )
                            return False
                        
                        # Validate numeric fields are non-negative
                        numeric_fields = ["RequestedQuantity", "CurrentStock", "IncomingPurchases", 
                                        "ManufacturingConsumption", "TotalAvailable", "Deficit", "Surplus"]
                        for field in numeric_fields:
                            if result[field] < 0:
                                self.log_test(
                                    "CSV Analysis - Valid Basic", 
                                    False, 
                                    f"Negative value for {field} in {result['CodArticle']}: {result[field]}"
                                )
                                return False
                    
                    # Validate summary totals match results
                    total_items = summary["total_items"]
                    items_sufficient = len([r for r in results if r["Status"] == "SUFFICIENT"])
                    items_with_deficit = len([r for r in results if r["Status"] == "DEFICIT"])
                    
                    if total_items != 5:
                        self.log_test(
                            "CSV Analysis - Valid Basic", 
                            False, 
                            f"Summary total_items ({total_items}) doesn't match expected (5)"
                        )
                        return False
                    
                    if summary["items_sufficient"] != items_sufficient:
                        self.log_test(
                            "CSV Analysis - Valid Basic", 
                            False, 
                            f"Summary items_sufficient ({summary['items_sufficient']}) doesn't match actual ({items_sufficient})"
                        )
                        return False
                    
                    if summary["items_with_deficit"] != items_with_deficit:
                        self.log_test(
                            "CSV Analysis - Valid Basic", 
                            False, 
                            f"Summary items_with_deficit ({summary['items_with_deficit']}) doesn't match actual ({items_with_deficit})"
                        )
                        return False
                    
                    self.log_test(
                        "CSV Analysis - Valid Basic", 
                        True, 
                        f"Analysis successful - {total_items} items processed, {items_sufficient} sufficient, {items_with_deficit} with deficit"
                    )
                    return True
                    
                else:
                    self.log_test("CSV Analysis - Valid Basic", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "CSV Analysis - Valid Basic", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_test("CSV Analysis - Valid Basic", False, f"Exception: {str(e)}")
            return False
    
    def test_csv_analysis_article_not_found(self) -> bool:
        """Test CSV analysis with non-existent article"""
        try:
            print(f"\n📊 Testing CSV analysis with non-existent article...")
            
            # Create CSV with non-existent article
            csv_content = """CodArticle,Quantity
NOEXISTE123,100
ART0001,50"""
            
            files = {
                'file': ('test_not_found.csv', csv_content, 'text/csv')
            }
            
            response = self.session.post(
                f"{API_BASE}/calculator/analyze_csv",
                files=files,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    analysis_data = data["data"]
                    summary = analysis_data["summary"]
                    results = analysis_data["results"]
                    
                    # Should have items_not_found > 0
                    if summary["items_not_found"] == 0:
                        self.log_test(
                            "CSV Analysis - Article Not Found", 
                            False, 
                            "Expected items_not_found > 0 but got 0"
                        )
                        return False
                    
                    # Find the not found result
                    not_found_results = [r for r in results if r.get("Status") == "NOT_FOUND"]
                    if len(not_found_results) == 0:
                        self.log_test(
                            "CSV Analysis - Article Not Found", 
                            False, 
                            "No results with Status='NOT_FOUND' found"
                        )
                        return False
                    
                    not_found_result = not_found_results[0]
                    if not_found_result["CodArticle"] != "NOEXISTE123":
                        self.log_test(
                            "CSV Analysis - Article Not Found", 
                            False, 
                            f"Expected NOEXISTE123 to be not found, but got {not_found_result['CodArticle']}"
                        )
                        return False
                    
                    self.log_test(
                        "CSV Analysis - Article Not Found", 
                        True, 
                        f"Correctly identified {summary['items_not_found']} non-existent articles"
                    )
                    return True
                    
                else:
                    self.log_test("CSV Analysis - Article Not Found", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "CSV Analysis - Article Not Found", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_test("CSV Analysis - Article Not Found", False, f"Exception: {str(e)}")
            return False
    
    def test_csv_analysis_invalid_format(self) -> bool:
        """Test CSV analysis with invalid format (missing columns)"""
        try:
            print(f"\n📊 Testing CSV analysis with invalid format...")
            
            # Create CSV with wrong columns
            csv_content = """ArticleCode,Amount
ART0001,100
ART0002,50"""
            
            files = {
                'file': ('test_invalid.csv', csv_content, 'text/csv')
            }
            
            response = self.session.post(
                f"{API_BASE}/calculator/analyze_csv",
                files=files,
                timeout=30
            )
            
            # Should return 400 error
            if response.status_code == 400:
                data = response.json()
                if "detail" in data and "columnas" in data["detail"].lower():
                    self.log_test(
                        "CSV Analysis - Invalid Format", 
                        True, 
                        f"Correctly rejected invalid CSV format: {data['detail']}"
                    )
                    return True
                else:
                    self.log_test(
                        "CSV Analysis - Invalid Format", 
                        False, 
                        f"Got 400 but wrong error message: {data.get('detail', 'No detail')}"
                    )
                    return False
            else:
                self.log_test(
                    "CSV Analysis - Invalid Format", 
                    False, 
                    f"Expected HTTP 400, got {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_test("CSV Analysis - Invalid Format", False, f"Exception: {str(e)}")
            return False
    
    def test_csv_analysis_invalid_quantity(self) -> bool:
        """Test CSV analysis with invalid quantity values"""
        try:
            print(f"\n📊 Testing CSV analysis with invalid quantity...")
            
            # Create CSV with invalid quantity
            csv_content = """CodArticle,Quantity
ART0001,abc
ART0002,50"""
            
            files = {
                'file': ('test_invalid_qty.csv', csv_content, 'text/csv')
            }
            
            response = self.session.post(
                f"{API_BASE}/calculator/analyze_csv",
                files=files,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    results = data["data"]["results"]
                    
                    # Find the error result
                    error_results = [r for r in results if r.get("Status") == "ERROR"]
                    if len(error_results) == 0:
                        self.log_test(
                            "CSV Analysis - Invalid Quantity", 
                            False, 
                            "No results with Status='ERROR' found for invalid quantity"
                        )
                        return False
                    
                    error_result = error_results[0]
                    if "inválida" not in error_result.get("Error", "").lower():
                        self.log_test(
                            "CSV Analysis - Invalid Quantity", 
                            False, 
                            f"Expected 'cantidad inválida' error, got: {error_result.get('Error', 'No error')}"
                        )
                        return False
                    
                    self.log_test(
                        "CSV Analysis - Invalid Quantity", 
                        True, 
                        "Correctly handled invalid quantity with ERROR status"
                    )
                    return True
                    
                else:
                    self.log_test("CSV Analysis - Invalid Quantity", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "CSV Analysis - Invalid Quantity", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_test("CSV Analysis - Invalid Quantity", False, f"Exception: {str(e)}")
            return False
    
    def test_csv_analysis_non_csv_file(self) -> bool:
        """Test CSV analysis with non-CSV file"""
        try:
            print(f"\n📊 Testing CSV analysis with non-CSV file...")
            
            # Create text file content
            text_content = "This is not a CSV file"
            
            files = {
                'file': ('test_file.txt', text_content, 'text/plain')
            }
            
            response = self.session.post(
                f"{API_BASE}/calculator/analyze_csv",
                files=files,
                timeout=30
            )
            
            # Should return 400 error
            if response.status_code == 400:
                data = response.json()
                if "detail" in data and "csv" in data["detail"].lower():
                    self.log_test(
                        "CSV Analysis - Non-CSV File", 
                        True, 
                        f"Correctly rejected non-CSV file: {data['detail']}"
                    )
                    return True
                else:
                    self.log_test(
                        "CSV Analysis - Non-CSV File", 
                        False, 
                        f"Got 400 but wrong error message: {data.get('detail', 'No detail')}"
                    )
                    return False
            else:
                self.log_test(
                    "CSV Analysis - Non-CSV File", 
                    False, 
                    f"Expected HTTP 400, got {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_test("CSV Analysis - Non-CSV File", False, f"Exception: {str(e)}")
            return False

    def test_purchase_lines_attributes(self) -> bool:
        """Test GET /api/purchase_lines/attributes endpoint"""
        try:
            print(f"\n🔍 Testing purchase lines attributes endpoint...")
            response = self.session.get(f"{API_BASE}/purchase_lines/attributes", timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    attributes_data = data["data"]
                    
                    # Validate structure
                    required_fields = ["attribute1", "attribute2", "attribute3"]
                    missing_fields = [f for f in required_fields if f not in attributes_data]
                    if missing_fields:
                        self.log_test(
                            "Purchase Lines Attributes", 
                            False, 
                            f"Missing fields: {missing_fields}",
                            {"response": attributes_data}
                        )
                        return False
                    
                    # Validate expected values
                    expected_attr1 = ["Material-A", "Material-B", "Material-C", "Material-D"]
                    expected_attr2 = ["Familia-X", "Familia-Y", "Familia-Z"]
                    expected_attr3 = ["Serie-1", "Serie-2", "Serie-3", "Serie-4"]
                    
                    attr1_values = attributes_data["attribute1"]
                    attr2_values = attributes_data["attribute2"]
                    attr3_values = attributes_data["attribute3"]
                    
                    # Check if arrays are sorted and contain expected values
                    if not all(val in expected_attr1 for val in attr1_values):
                        self.log_test(
                            "Purchase Lines Attributes", 
                            False, 
                            f"Unexpected attribute1 values: {attr1_values}",
                            {"expected": expected_attr1}
                        )
                        return False
                    
                    if not all(val in expected_attr2 for val in attr2_values):
                        self.log_test(
                            "Purchase Lines Attributes", 
                            False, 
                            f"Unexpected attribute2 values: {attr2_values}",
                            {"expected": expected_attr2}
                        )
                        return False
                    
                    if not all(val in expected_attr3 for val in attr3_values):
                        self.log_test(
                            "Purchase Lines Attributes", 
                            False, 
                            f"Unexpected attribute3 values: {attr3_values}",
                            {"expected": expected_attr3}
                        )
                        return False
                    
                    # Check if arrays are sorted
                    if attr1_values != sorted(attr1_values):
                        self.log_test(
                            "Purchase Lines Attributes", 
                            False, 
                            f"attribute1 values not sorted: {attr1_values}"
                        )
                        return False
                    
                    self.log_test(
                        "Purchase Lines Attributes", 
                        True, 
                        f"Attributes OK - attr1: {len(attr1_values)}, attr2: {len(attr2_values)}, attr3: {len(attr3_values)} values"
                    )
                    return True
                    
                else:
                    self.log_test("Purchase Lines Attributes", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Purchase Lines Attributes", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_test("Purchase Lines Attributes", False, f"Exception: {str(e)}")
            return False

    def test_stock_attributes(self) -> bool:
        """Test GET /api/stock/attributes endpoint"""
        try:
            print(f"\n🔍 Testing stock attributes endpoint...")
            response = self.session.get(f"{API_BASE}/stock/attributes", timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    attributes_data = data["data"]
                    
                    # Validate structure
                    required_fields = ["attribute1", "attribute2", "attribute3"]
                    missing_fields = [f for f in required_fields if f not in attributes_data]
                    if missing_fields:
                        self.log_test(
                            "Stock Attributes", 
                            False, 
                            f"Missing fields: {missing_fields}",
                            {"response": attributes_data}
                        )
                        return False
                    
                    # Validate expected values
                    expected_attr1 = ["Material-A", "Material-B", "Material-C", "Material-D"]
                    expected_attr2 = ["Familia-X", "Familia-Y", "Familia-Z"]
                    expected_attr3 = ["Serie-1", "Serie-2", "Serie-3", "Serie-4"]
                    
                    attr1_values = attributes_data["attribute1"]
                    attr2_values = attributes_data["attribute2"]
                    attr3_values = attributes_data["attribute3"]
                    
                    # Check if arrays contain expected values
                    if not all(val in expected_attr1 for val in attr1_values):
                        self.log_test(
                            "Stock Attributes", 
                            False, 
                            f"Unexpected attribute1 values: {attr1_values}",
                            {"expected": expected_attr1}
                        )
                        return False
                    
                    if not all(val in expected_attr2 for val in attr2_values):
                        self.log_test(
                            "Stock Attributes", 
                            False, 
                            f"Unexpected attribute2 values: {attr2_values}",
                            {"expected": expected_attr2}
                        )
                        return False
                    
                    if not all(val in expected_attr3 for val in attr3_values):
                        self.log_test(
                            "Stock Attributes", 
                            False, 
                            f"Unexpected attribute3 values: {attr3_values}",
                            {"expected": expected_attr3}
                        )
                        return False
                    
                    # Check if arrays are sorted
                    if attr1_values != sorted(attr1_values):
                        self.log_test(
                            "Stock Attributes", 
                            False, 
                            f"attribute1 values not sorted: {attr1_values}"
                        )
                        return False
                    
                    self.log_test(
                        "Stock Attributes", 
                        True, 
                        f"Attributes OK - attr1: {len(attr1_values)}, attr2: {len(attr2_values)}, attr3: {len(attr3_values)} values"
                    )
                    return True
                    
                else:
                    self.log_test("Stock Attributes", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Stock Attributes", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_test("Stock Attributes", False, f"Exception: {str(e)}")
            return False

    def test_purchase_lines_filters(self) -> bool:
        """Test GET /api/purchase_lines with attribute filters"""
        try:
            print(f"\n🔍 Testing purchase lines with attribute filters...")
            
            # Test 1: No filters - should return all lines
            response = self.session.get(f"{API_BASE}/purchase_lines", timeout=30)
            if response.status_code != 200:
                self.log_test(
                    "Purchase Lines Filters - No Filter", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            data = response.json()
            if not data.get("success") or "data" not in data:
                self.log_test("Purchase Lines Filters - No Filter", False, "Invalid response format", data)
                return False
            
            all_lines = data["data"]["lines"]
            total_lines = len(all_lines)
            
            if total_lines == 0:
                self.log_test("Purchase Lines Filters - No Filter", False, "No purchase lines found")
                return False
            
            self.log_test(
                "Purchase Lines Filters - No Filter", 
                True, 
                f"Retrieved {total_lines} purchase lines"
            )
            
            # Test 2: Filter by attribute1=Material-A
            response = self.session.get(f"{API_BASE}/purchase_lines?attribute1=Material-A", timeout=30)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    filtered_lines = data["data"]["lines"]
                    
                    # Verify all lines have attribute1=Material-A
                    invalid_lines = [l for l in filtered_lines if l.get("Attribute1") != "Material-A"]
                    if invalid_lines:
                        self.log_test(
                            "Purchase Lines Filters - Attribute1", 
                            False, 
                            f"Found {len(invalid_lines)} lines not matching attribute1=Material-A"
                        )
                        return False
                    
                    self.log_test(
                        "Purchase Lines Filters - Attribute1", 
                        True, 
                        f"Filter attribute1=Material-A returned {len(filtered_lines)} lines"
                    )
                else:
                    self.log_test("Purchase Lines Filters - Attribute1", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Purchase Lines Filters - Attribute1", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            # Test 3: Filter by attribute2=Familia-X
            response = self.session.get(f"{API_BASE}/purchase_lines?attribute2=Familia-X", timeout=30)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    filtered_lines = data["data"]["lines"]
                    
                    # Verify all lines have attribute2=Familia-X
                    invalid_lines = [l for l in filtered_lines if l.get("Attribute2") != "Familia-X"]
                    if invalid_lines:
                        self.log_test(
                            "Purchase Lines Filters - Attribute2", 
                            False, 
                            f"Found {len(invalid_lines)} lines not matching attribute2=Familia-X"
                        )
                        return False
                    
                    self.log_test(
                        "Purchase Lines Filters - Attribute2", 
                        True, 
                        f"Filter attribute2=Familia-X returned {len(filtered_lines)} lines"
                    )
                else:
                    self.log_test("Purchase Lines Filters - Attribute2", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Purchase Lines Filters - Attribute2", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            # Test 4: Filter by attribute3=Serie-1
            response = self.session.get(f"{API_BASE}/purchase_lines?attribute3=Serie-1", timeout=30)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    filtered_lines = data["data"]["lines"]
                    
                    # Verify all lines have attribute3=Serie-1
                    invalid_lines = [l for l in filtered_lines if l.get("Attribute3") != "Serie-1"]
                    if invalid_lines:
                        self.log_test(
                            "Purchase Lines Filters - Attribute3", 
                            False, 
                            f"Found {len(invalid_lines)} lines not matching attribute3=Serie-1"
                        )
                        return False
                    
                    self.log_test(
                        "Purchase Lines Filters - Attribute3", 
                        True, 
                        f"Filter attribute3=Serie-1 returned {len(filtered_lines)} lines"
                    )
                else:
                    self.log_test("Purchase Lines Filters - Attribute3", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Purchase Lines Filters - Attribute3", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            # Test 5: Combined filters - attribute1=Material-B&attribute2=Familia-Y
            response = self.session.get(f"{API_BASE}/purchase_lines?attribute1=Material-B&attribute2=Familia-Y", timeout=30)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    filtered_lines = data["data"]["lines"]
                    
                    # Verify all lines match both filters
                    invalid_lines = [
                        l for l in filtered_lines 
                        if l.get("Attribute1") != "Material-B" or l.get("Attribute2") != "Familia-Y"
                    ]
                    if invalid_lines:
                        self.log_test(
                            "Purchase Lines Filters - Combined", 
                            False, 
                            f"Found {len(invalid_lines)} lines not matching combined filters"
                        )
                        return False
                    
                    self.log_test(
                        "Purchase Lines Filters - Combined", 
                        True, 
                        f"Combined filters returned {len(filtered_lines)} lines"
                    )
                else:
                    self.log_test("Purchase Lines Filters - Combined", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Purchase Lines Filters - Combined", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            return True
                
        except Exception as e:
            self.log_test("Purchase Lines Filters", False, f"Exception: {str(e)}")
            return False

    def test_stock_filters(self) -> bool:
        """Test GET /api/stock with attribute filters"""
        try:
            print(f"\n🔍 Testing stock with attribute filters...")
            
            # Test 1: No filters - should return all stock
            response = self.session.get(f"{API_BASE}/stock", timeout=30)
            if response.status_code != 200:
                self.log_test(
                    "Stock Filters - No Filter", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            data = response.json()
            if not data.get("success") or "data" not in data:
                self.log_test("Stock Filters - No Filter", False, "Invalid response format", data)
                return False
            
            all_stock = data["data"]["stock"]
            total_stock = len(all_stock)
            
            if total_stock == 0:
                self.log_test("Stock Filters - No Filter", False, "No stock items found")
                return False
            
            self.log_test(
                "Stock Filters - No Filter", 
                True, 
                f"Retrieved {total_stock} stock items"
            )
            
            # Test 2: Filter by attribute1=Material-C
            response = self.session.get(f"{API_BASE}/stock?attribute1=Material-C", timeout=30)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    filtered_stock = data["data"]["stock"]
                    
                    # Verify all items have attribute1=Material-C
                    invalid_items = [s for s in filtered_stock if s.get("Attribute1") != "Material-C"]
                    if invalid_items:
                        self.log_test(
                            "Stock Filters - Attribute1", 
                            False, 
                            f"Found {len(invalid_items)} items not matching attribute1=Material-C"
                        )
                        return False
                    
                    self.log_test(
                        "Stock Filters - Attribute1", 
                        True, 
                        f"Filter attribute1=Material-C returned {len(filtered_stock)} items"
                    )
                else:
                    self.log_test("Stock Filters - Attribute1", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Stock Filters - Attribute1", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            # Test 3: Filter by attribute2=Familia-Z
            response = self.session.get(f"{API_BASE}/stock?attribute2=Familia-Z", timeout=30)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    filtered_stock = data["data"]["stock"]
                    
                    # Verify all items have attribute2=Familia-Z
                    invalid_items = [s for s in filtered_stock if s.get("Attribute2") != "Familia-Z"]
                    if invalid_items:
                        self.log_test(
                            "Stock Filters - Attribute2", 
                            False, 
                            f"Found {len(invalid_items)} items not matching attribute2=Familia-Z"
                        )
                        return False
                    
                    self.log_test(
                        "Stock Filters - Attribute2", 
                        True, 
                        f"Filter attribute2=Familia-Z returned {len(filtered_stock)} items"
                    )
                else:
                    self.log_test("Stock Filters - Attribute2", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Stock Filters - Attribute2", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            # Test 4: Filter by attribute3=Serie-2
            response = self.session.get(f"{API_BASE}/stock?attribute3=Serie-2", timeout=30)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    filtered_stock = data["data"]["stock"]
                    
                    # Verify all items have attribute3=Serie-2
                    invalid_items = [s for s in filtered_stock if s.get("Attribute3") != "Serie-2"]
                    if invalid_items:
                        self.log_test(
                            "Stock Filters - Attribute3", 
                            False, 
                            f"Found {len(invalid_items)} items not matching attribute3=Serie-2"
                        )
                        return False
                    
                    self.log_test(
                        "Stock Filters - Attribute3", 
                        True, 
                        f"Filter attribute3=Serie-2 returned {len(filtered_stock)} items"
                    )
                else:
                    self.log_test("Stock Filters - Attribute3", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Stock Filters - Attribute3", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            # Test 5: Triple combined filters - attribute1=Material-A&attribute2=Familia-X&attribute3=Serie-1
            response = self.session.get(f"{API_BASE}/stock?attribute1=Material-A&attribute2=Familia-X&attribute3=Serie-1", timeout=30)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    filtered_stock = data["data"]["stock"]
                    
                    # Verify all items match all three filters
                    invalid_items = [
                        s for s in filtered_stock 
                        if (s.get("Attribute1") != "Material-A" or 
                            s.get("Attribute2") != "Familia-X" or 
                            s.get("Attribute3") != "Serie-1")
                    ]
                    if invalid_items:
                        self.log_test(
                            "Stock Filters - Triple Combined", 
                            False, 
                            f"Found {len(invalid_items)} items not matching all three filters"
                        )
                        return False
                    
                    self.log_test(
                        "Stock Filters - Triple Combined", 
                        True, 
                        f"Triple combined filters returned {len(filtered_stock)} items"
                    )
                else:
                    self.log_test("Stock Filters - Triple Combined", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Stock Filters - Triple Combined", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            return True
                
        except Exception as e:
            self.log_test("Stock Filters", False, f"Exception: {str(e)}")
            return False

    def test_attribute_data_validation(self) -> bool:
        """Test that purchase lines and stock items include attribute fields"""
        try:
            print(f"\n🔍 Testing attribute data validation...")
            
            # Test purchase lines include attributes
            response = self.session.get(f"{API_BASE}/purchase_lines", timeout=30)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    lines = data["data"]["lines"]
                    if lines:
                        sample_line = lines[0]
                        required_attrs = ["Attribute1", "Attribute2", "Attribute3"]
                        missing_attrs = [attr for attr in required_attrs if attr not in sample_line]
                        
                        if missing_attrs:
                            self.log_test(
                                "Attribute Data Validation - Purchase Lines", 
                                False, 
                                f"Purchase lines missing attributes: {missing_attrs}",
                                {"sample_line_keys": list(sample_line.keys())}
                            )
                            return False
                        
                        # Validate attribute values are from expected sets
                        expected_values = {
                            "Attribute1": ["Material-A", "Material-B", "Material-C", "Material-D"],
                            "Attribute2": ["Familia-X", "Familia-Y", "Familia-Z"],
                            "Attribute3": ["Serie-1", "Serie-2", "Serie-3", "Serie-4"]
                        }
                        
                        for attr, expected in expected_values.items():
                            if sample_line[attr] not in expected:
                                self.log_test(
                                    "Attribute Data Validation - Purchase Lines", 
                                    False, 
                                    f"Invalid {attr} value: {sample_line[attr]}, expected one of {expected}"
                                )
                                return False
                        
                        self.log_test(
                            "Attribute Data Validation - Purchase Lines", 
                            True, 
                            f"Purchase lines include valid attributes: {sample_line['Attribute1']}, {sample_line['Attribute2']}, {sample_line['Attribute3']}"
                        )
                    else:
                        self.log_test("Attribute Data Validation - Purchase Lines", False, "No purchase lines found")
                        return False
                else:
                    self.log_test("Attribute Data Validation - Purchase Lines", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Attribute Data Validation - Purchase Lines", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            # Test stock items include attributes
            response = self.session.get(f"{API_BASE}/stock", timeout=30)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "data" in data:
                    stock_items = data["data"]["stock"]
                    if stock_items:
                        sample_item = stock_items[0]
                        required_attrs = ["Attribute1", "Attribute2", "Attribute3"]
                        missing_attrs = [attr for attr in required_attrs if attr not in sample_item]
                        
                        if missing_attrs:
                            self.log_test(
                                "Attribute Data Validation - Stock", 
                                False, 
                                f"Stock items missing attributes: {missing_attrs}",
                                {"sample_item_keys": list(sample_item.keys())}
                            )
                            return False
                        
                        # Validate attribute values are from expected sets
                        expected_values = {
                            "Attribute1": ["Material-A", "Material-B", "Material-C", "Material-D"],
                            "Attribute2": ["Familia-X", "Familia-Y", "Familia-Z"],
                            "Attribute3": ["Serie-1", "Serie-2", "Serie-3", "Serie-4"]
                        }
                        
                        for attr, expected in expected_values.items():
                            if sample_item[attr] not in expected:
                                self.log_test(
                                    "Attribute Data Validation - Stock", 
                                    False, 
                                    f"Invalid {attr} value: {sample_item[attr]}, expected one of {expected}"
                                )
                                return False
                        
                        self.log_test(
                            "Attribute Data Validation - Stock", 
                            True, 
                            f"Stock items include valid attributes: {sample_item['Attribute1']}, {sample_item['Attribute2']}, {sample_item['Attribute3']}"
                        )
                    else:
                        self.log_test("Attribute Data Validation - Stock", False, "No stock items found")
                        return False
                else:
                    self.log_test("Attribute Data Validation - Stock", False, "Invalid response format", data)
                    return False
            else:
                self.log_test(
                    "Attribute Data Validation - Stock", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
            
            return True
                
        except Exception as e:
            self.log_test("Attribute Data Validation", False, f"Exception: {str(e)}")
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
        
        # Step 2: Test Attribute Filter endpoints (HIGH PRIORITY - Current Focus)
        print("\n" + "=" * 50)
        print("🔍 ATTRIBUTE FILTER TESTS (HIGH PRIORITY)")
        print("=" * 50)
        
        attribute_tests_passed = 0
        attribute_tests_total = 6
        
        attribute_test_methods = [
            self.test_purchase_lines_attributes,
            self.test_stock_attributes,
            self.test_purchase_lines_filters,
            self.test_stock_filters,
            self.test_attribute_data_validation
        ]
        
        for test_method in attribute_test_methods:
            if test_method():
                attribute_tests_passed += 1
            time.sleep(0.5)  # Small delay between requests
        
        # Step 3: Test CSV Analysis endpoints (COMPLETED - Verification)
        print("\n" + "=" * 40)
        print("📊 CSV ANALYSIS TESTS (VERIFICATION)")
        print("=" * 40)
        
        csv_tests_passed = 0
        csv_tests_total = 5
        
        csv_test_methods = [
            self.test_csv_analysis_valid_basic,
            self.test_csv_analysis_article_not_found,
            self.test_csv_analysis_invalid_format,
            self.test_csv_analysis_invalid_quantity,
            self.test_csv_analysis_non_csv_file
        ]
        
        for test_method in csv_test_methods:
            if test_method():
                csv_tests_passed += 1
            time.sleep(0.5)  # Small delay between requests
        
        # Step 4: Test KPIs endpoint (baseline functionality)
        kpis_ok = self.test_kpis_endpoint()
        
        # Step 5: Test mock data generation
        mock_data_ok = self.test_mock_data_generation()
        
        # Step 6: Test order tracking with multiple orders
        sample_orders = self.get_sample_orders()
        if not sample_orders:
            print("\n❌ Could not get sample orders for testing")
            return False
        
        tracking_tests_passed = 0
        tracking_tests_total = min(len(sample_orders), 3)  # Test up to 3 orders
        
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
        print(f"  🔍 Attribute Filters: {attribute_tests_passed}/{attribute_tests_total} tests")
        print(f"  📊 CSV Analysis: {csv_tests_passed}/{csv_tests_total} tests")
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