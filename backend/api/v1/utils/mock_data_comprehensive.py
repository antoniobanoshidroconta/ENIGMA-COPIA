"""
Generador de datos mock completo basado en el esquema RPS real
"""
from datetime import datetime, timedelta, date
from typing import List, Dict, Any
import random
import uuid

# Configuración de datos base
WAREHOUSE_CODES = ["ALM01", "ALM02", "ALM03"]
WAREHOUSE_NAMES = ["Almacén Principal", "Almacén Auxiliar", "Almacén Producción"]

SUPPLIER_CODES = ["PROV001", "PROV002", "PROV003", "PROV004", "PROV005"]
SUPPLIER_NAMES = [
    "Aceros Industriales SA",
    "Componentes Hidráulicos SL",
    "Válvulas y Accesorios Madrid",
    "Tornillería Industrial",
    "Materiales Especiales BCN"
]

ARTICLE_TYPES = ["PRODUCT", "COMPONENT", "RAW_MATERIAL", "CONSUMABLE"]
ARTICLE_CATEGORIES_A1 = ["Válvulas", "Bridas", "Tubos", "Accesorios", "Actuadores"]
ARTICLE_CATEGORIES_A2 = ["DN50", "DN80", "DN100", "DN150", "DN200"]
ARTICLE_CATEGORIES_A3 = ["PN10", "PN16", "PN25", "PN40"]

MO_SITUATIONS = {
    "CREATED": "Creada",
    "PLANNED": "Planificada",
    "LAUNCHED": "Lanzada",
    "IN_PROGRESS": "En Progreso",
    "PAUSED": "Pausada",
    "COMPLETED": "Completada",
    "CLOSED": "Cerrada",
    "CANCELLED": "Cancelada"
}

PURCHASE_STATUS = ["PENDING", "CONFIRMED", "PARTIAL", "COMPLETED", "CANCELLED"]
TASK_STATUS = ["PENDING", "IN_PROGRESS", "COMPLETED", "BLOCKED"]


def generate_id(prefix: str = "") -> str:
    """Genera un ID único"""
    return f"{prefix}{uuid.uuid4().hex[:8].upper()}"


def random_date(start_days_ago: int, end_days_ago: int) -> date:
    """Genera una fecha aleatoria en un rango"""
    start = datetime.now() - timedelta(days=start_days_ago)
    end = datetime.now() - timedelta(days=end_days_ago)
    delta = end - start
    random_days = random.randint(0, delta.days)
    return (start + timedelta(days=random_days)).date()


def generate_mock_articles(count: int = 50) -> List[Dict[str, Any]]:
    """Genera artículos mock basados en STKArticle"""
    articles = []
    for i in range(count):
        article_id = f"ART{str(i+1).zfill(4)}"
        article_type = random.choice(ARTICLE_TYPES)
        cat_a1 = random.choice(ARTICLE_CATEGORIES_A1)
        cat_a2 = random.choice(ARTICLE_CATEGORIES_A2)
        cat_a3 = random.choice(ARTICLE_CATEGORIES_A3)
        
        base_price = random.uniform(10, 500)
        
        articles.append({
            "IDArticle": article_id,
            "CodCompany": "HIDROCONTA",
            "CodArticle": article_id,
            "Description": f"{cat_a1} {cat_a2} {cat_a3}",
            "TechnicalDescription": f"Especificación técnica {article_id}",
            "ArticleType": article_type,
            "IDMeasureUnit": "UNI",
            "Weight": round(random.uniform(0.5, 50), 2),
            "Volume": round(random.uniform(0.1, 10), 3),
            "StandardCost": round(base_price * 0.6, 2),
            "AverageCost": round(base_price * 0.65, 2),
            "LastCost": round(base_price * 0.7, 2),
            "SalePrice": round(base_price, 2),
            "IDSupplierDefault": random.choice(SUPPLIER_CODES),
            "LeadTimeDays": random.randint(1, 30),
            "MinimumStock": random.randint(10, 100),
            "MaximumStock": random.randint(200, 1000),
            "ReorderPoint": random.randint(50, 150),
            "Active": True,
            "AvailabilityDays": random.randint(1, 15),
            "CategoryA1": cat_a1,
            "CategoryA2": cat_a2,
            "CategoryA3": cat_a3,
            "Attribute1": random.choice(["Material-A", "Material-B", "Material-C", "Material-D"]),
            "Attribute2": random.choice(["Familia-X", "Familia-Y", "Familia-Z"]),
            "Attribute3": random.choice(["Serie-1", "Serie-2", "Serie-3", "Serie-4"]),
            "CreatedAt": datetime.now().isoformat(),
            "UpdatedAt": datetime.now().isoformat()
        })
    return articles


def generate_mock_warehouses() -> List[Dict[str, Any]]:
    """Genera almacenes mock"""
    warehouses = []
    for i, (code, name) in enumerate(zip(WAREHOUSE_CODES, WAREHOUSE_NAMES)):
        warehouses.append({
            "IDWarehouse": f"WH{str(i+1).zfill(3)}",
            "CodCompany": "HIDROCONTA",
            "CodWarehouse": code,
            "Description": name,
            "Address": f"Polígono Industrial {i+1}",
            "City": ["Madrid", "Barcelona", "Valencia"][i],
            "PostalCode": f"280{i}0",
            "Province": ["Madrid", "Barcelona", "Valencia"][i],
            "Country": "ES",
            "WarehouseType": ["MAIN", "AUXILIARY", "PRODUCTION"][i],
            "Active": True,
            "CreatedAt": datetime.now().isoformat(),
            "UpdatedAt": datetime.now().isoformat()
        })
    return warehouses


def generate_mock_stock(articles: List[Dict[str, Any]], warehouses: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Genera stock mock para artículos y almacenes"""
    stock_entries = []
    for article in articles:
        for warehouse in warehouses:
            quantity = random.randint(0, 500)
            reserved = random.randint(0, min(quantity, 100))
            
            stock_entries.append({
                "IDStock": generate_id("STK"),
                "CodCompany": "HIDROCONTA",
                "IDArticle": article["IDArticle"],
                "IDWarehouse": warehouse["IDWarehouse"],
                "Quantity": quantity,
                "ReservedQuantity": reserved,
                "AvailableQuantity": quantity - reserved,
                "MinimumStock": article["MinimumStock"],
                "MaximumStock": article.get("MaximumStock"),
                "ReorderPoint": article.get("ReorderPoint"),
                "Location": f"P{random.randint(1,10)}-E{random.randint(1,20)}",
                "LastMovementDate": datetime.now().isoformat(),
                "AverageCost": article["AverageCost"],
                "TotalValue": round(quantity * article["AverageCost"], 2),
                "CreatedAt": datetime.now().isoformat(),
                "UpdatedAt": datetime.now().isoformat()
            })
    return stock_entries


def generate_mock_suppliers() -> List[Dict[str, Any]]:
    """Genera proveedores mock"""
    suppliers = []
    cities = ["Madrid", "Barcelona", "Valencia", "Bilbao", "Sevilla"]
    
    for i, (code, name) in enumerate(zip(SUPPLIER_CODES, SUPPLIER_NAMES)):
        suppliers.append({
            "IDSupplier": f"SUP{str(i+1).zfill(3)}",
            "CodCompany": "HIDROCONTA",
            "CodSupplier": code,
            "Name": name,
            "TradeName": name,
            "TaxID": f"B{random.randint(10000000, 99999999)}",
            "Address": f"Calle Industrial {i+1}, {random.randint(1,100)}",
            "City": cities[i],
            "PostalCode": f"{28000 + i*100}",
            "Province": cities[i],
            "Country": "ES",
            "Phone": f"+34 9{random.randint(10,99)} {random.randint(100,999)} {random.randint(100,999)}",
            "Email": f"info@{code.lower()}.com",
            "ContactPerson": f"Responsable {name.split()[0]}",
            "PaymentMethod": random.choice(["TRANSFER", "CHECK", "CARD"]),
            "PaymentTerms": random.choice(["30 días", "60 días", "90 días", "Contado"]),
            "Active": True,
            "CreatedAt": datetime.now().isoformat(),
            "UpdatedAt": datetime.now().isoformat()
        })
    return suppliers


def generate_mock_manufacturing_orders(count: int = 30, articles: List[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
    """Genera órdenes de fabricación mock"""
    if not articles:
        articles = generate_mock_articles(20)
    
    orders = []
    for i in range(count):
        order_id = f"OF{str(i+1).zfill(5)}"
        article = random.choice(articles)
        situation = random.choice(list(MO_SITUATIONS.keys()))
        quantity = random.randint(10, 500)
        
        start_date = random_date(60, 30)
        end_date = start_date + timedelta(days=random.randint(5, 30))
        
        # Create a simple line for the manufacturing order
        produced_qty = 0
        if situation == "COMPLETED":
            produced_qty = quantity
        elif situation == "IN_PROGRESS":
            produced_qty = random.randint(0, quantity)
        
        lines = [{
            "IDArticle": article["IDArticle"],
            "Quantity": quantity,
            "ProducedQuantity": produced_qty
        }]
        
        orders.append({
            "IDManufacturingOrder": order_id,
            "CodCompany": "HIDROCONTA",
            "CodManufacturingOrder": order_id,
            "IDArticle": article["IDArticle"],
            "ArticleDescription": article["Description"],
            "IDStructure": f"STR{str(random.randint(1,10)).zfill(3)}",
            "Description": f"Fabricación {article['Description']} - Lote {i+1}",
            "Quantity": quantity,
            "IDWareHouse": random.choice(WAREHOUSE_CODES),
            "PlannedStartDate": start_date.isoformat(),
            "PlannedEndDate": end_date.isoformat(),
            "RealEndDate": end_date.isoformat() if situation == "COMPLETED" else None,
            "Priority": random.randint(1, 10),
            "IDMOSituation": situation,
            "SituationDescription": MO_SITUATIONS[situation],
            "Status": situation,
            "Notes": f"Observaciones para {order_id}",
            "Historic": situation in ["COMPLETED", "CLOSED", "CANCELLED"],
            "Progress": random.randint(0, 100) if situation in ["IN_PROGRESS", "PAUSED"] else (100 if situation == "COMPLETED" else 0),
            "EstimatedCost": round(article["StandardCost"] * quantity, 2),
            "Lines": lines,
            "CreatedAt": (start_date - timedelta(days=random.randint(5, 15))).isoformat(),
            "UpdatedAt": datetime.now().isoformat()
        })
    return orders


def generate_mock_mo_tasks(manufacturing_order_id: str, count: int = 5) -> List[Dict[str, Any]]:
    """Genera tareas de OF mock"""
    tasks = []
    task_names = ["Preparación", "Corte", "Mecanizado", "Ensamblaje", "Control Calidad", "Embalaje"]
    
    for i in range(count):
        task_id = f"TSK{manufacturing_order_id[-5:]}{str(i+1).zfill(2)}"
        tasks.append({
            "IDMOTask": task_id,
            "CodCompany": "HIDROCONTA",
            "IDManufacturingOrder": manufacturing_order_id,
            "CodMOTask": task_id,
            "Description": task_names[i % len(task_names)],
            "Order": i + 1,
            "PreparationTime": round(random.uniform(0.5, 2), 2),
            "ExecutionTime": round(random.uniform(1, 8), 2),
            "RepetitionTime": round(random.uniform(0.1, 1), 2),
            "TimeUnit": "HOURS",
            "ProductEntry": i == (count - 1),
            "MaterialExit": i == 0,
            "TaskType": "NORMAL",
            "PlannedStartDate": (datetime.now() + timedelta(days=i)).date().isoformat(),
            "PlannedEndDate": (datetime.now() + timedelta(days=i+1)).date().isoformat(),
            "PercentProgress": random.randint(0, 100),
            "Status": random.choice(TASK_STATUS),
            "CreatedAt": datetime.now().isoformat(),
            "UpdatedAt": datetime.now().isoformat()
        })
    return tasks


def generate_mock_mo_materials(mo_task_id: str, articles: List[Dict[str, Any]] = None, count: int = 3) -> List[Dict[str, Any]]:
    """Genera materiales de tarea OF mock"""
    if not articles:
        articles = generate_mock_articles(20)
    
    materials = []
    for i in range(count):
        article = random.choice([a for a in articles if a["ArticleType"] in ["COMPONENT", "RAW_MATERIAL"]])
        mat_id = f"MAT{mo_task_id[-7:]}{str(i+1).zfill(2)}"
        quantity = random.uniform(1, 50)
        
        materials.append({
            "IDMOMaterial": mat_id,
            "CodCompany": "HIDROCONTA",
            "IDMOTask": mo_task_id,
            "CodMOMaterial": mat_id,
            "IDArticle": article["IDArticle"],
            "ArticleDescription": article["Description"],
            "Description": f"Material {article['Description']}",
            "Quantity": round(quantity, 2),
            "Alternative": False,
            "IDWareHouse": random.choice(WAREHOUSE_CODES),
            "MakeAutomaticOutput": True,
            "FixedQuantity": True,
            "ArticleType": article["ArticleType"],
            "MaterialType": "COMPONENT",
            "Critical": random.choice([True, False]),
            "Order": i + 1,
            "Status": random.choice(["PENDING", "RESERVED", "CONSUMED"]),
            "QuantityImputed": round(random.uniform(0, quantity), 2),
            "Completed": False,
            "CreatedAt": datetime.now().isoformat(),
            "UpdatedAt": datetime.now().isoformat()
        })
    return materials


def generate_mock_structures(articles: List[Dict[str, Any]] = None, count: int = 20) -> List[Dict[str, Any]]:
    """Genera estructuras (BOM) mock"""
    if not articles:
        articles = generate_mock_articles(20)
    
    structures = []
    for i in range(count):
        article = random.choice([a for a in articles if a["ArticleType"] == "PRODUCT"])
        struct_id = f"STR{str(i+1).zfill(4)}"
        
        structures.append({
            "IDStructure": struct_id,
            "CodCompany": "HIDROCONTA",
            "IDArticle": article["IDArticle"],
            "ArticleDescription": article["Description"],
            "Version": f"V{random.randint(1,5)}",
            "Active": True,
            "DateFrom": random_date(365, 30).isoformat(),
            "Description": f"Estructura de {article['Description']}",
            "TimeUnitDefault": "HOURS",
            "IDStructureType": f"STYPE{random.randint(1,3)}",
            "IDWareHouse": random.choice(WAREHOUSE_CODES),
            "AutomaticCodification": True,
            "PlanningDirection": random.choice(["BACKWARD", "FORWARD"]),
            "ComponentCount": random.randint(3, 15),
            "EstimatedCost": round(article["StandardCost"] * 0.8, 2),
            "CreatedAt": datetime.now().isoformat(),
            "UpdatedAt": datetime.now().isoformat()
        })
    return structures


def generate_mock_purchase_orders(suppliers: List[Dict[str, Any]] = None, count: int = 25) -> List[Dict[str, Any]]:
    """Genera órdenes de compra mock"""
    if not suppliers:
        suppliers = generate_mock_suppliers()
    
    # Get articles for lines
    articles = generate_mock_articles(50)
    
    orders = []
    for i in range(count):
        order_id = f"PC{str(i+1).zfill(5)}"
        supplier = random.choice(suppliers)
        order_date = random_date(90, 0)
        delivery_date = order_date + timedelta(days=random.randint(7, 45))
        status = random.choice(PURCHASE_STATUS)
        total = round(random.uniform(500, 15000), 2)
        
        # Generate lines for this order
        line_count = random.randint(1, 5)
        lines = generate_mock_purchase_order_lines(order_id, articles, line_count)
        
        orders.append({
            "IDOrder": order_id,
            "CodCompany": "HIDROCONTA",
            "CodOrder": order_id,
            "IDSupplier": supplier["IDSupplier"],
            "SupplierName": supplier["Name"],
            "OrderDate": order_date.isoformat(),
            "DeliveryDate": delivery_date.isoformat(),
            "IDWarehouse": random.choice(WAREHOUSE_CODES),
            "Status": status,
            "TotalAmount": total,
            "Currency": "EUR",
            "Notes": f"Pedido a {supplier['Name']}",
            "LineCount": len(lines),
            "Lines": lines,
            "CreatedAt": order_date.isoformat(),
            "UpdatedAt": datetime.now().isoformat()
        })
    return orders


def generate_mock_purchase_order_lines(order_id: str, articles: List[Dict[str, Any]] = None, count: int = 5) -> List[Dict[str, Any]]:
    """Genera líneas de orden de compra mock"""
    if not articles:
        articles = generate_mock_articles(20)
    
    lines = []
    for i in range(count):
        article = random.choice(articles)
        quantity = random.uniform(10, 200)
        unit_price = article["StandardCost"] * random.uniform(0.8, 1.2)
        discount = random.uniform(0, 15)
        net_amount = quantity * unit_price * (1 - discount / 100)
        tax = net_amount * 0.21
        total = net_amount + tax
        
        qty_received = random.uniform(0, quantity) if random.random() > 0.5 else 0
        
        lines.append({
            "IDOrderLine": f"LN{order_id[-5:]}{str(i+1).zfill(2)}",
            "CodCompany": "HIDROCONTA",
            "IDOrder": order_id,
            "LineNumber": i + 1,
            "IDArticle": article["IDArticle"],
            "ArticleDescription": article["Description"],
            "Description": article["Description"],
            "Quantity": round(quantity, 2),
            "UnitPrice": round(unit_price, 2),
            "DiscountPercent": round(discount, 2),
            "NetAmount": round(net_amount, 2),
            "TaxPercent": 21.0,
            "TotalAmount": round(total, 2),
            "DeliveryDate": (datetime.now() + timedelta(days=random.randint(7, 30))).date().isoformat(),
            "QuantityReceived": round(qty_received, 2),
            "QuantityPending": round(quantity - qty_received, 2),
            "Status": "PARTIAL" if qty_received > 0 and qty_received < quantity else ("COMPLETED" if qty_received >= quantity else "PENDING"),
            "ConfirmedShipment": random.choice([True, False]),
            "Attribute1": article.get("Attribute1", ""),
            "Attribute2": article.get("Attribute2", ""),
            "Attribute3": article.get("Attribute3", ""),
            "CreatedAt": datetime.now().isoformat(),
            "UpdatedAt": datetime.now().isoformat()
        })
    return lines


def generate_calculator_simulation(article_id: str, quantity: float) -> Dict[str, Any]:
    """Genera una simulación de calculadora de producción"""
    return {
        "ArticleID": article_id,
        "RequestedQuantity": quantity,
        "Feasible": random.choice([True, False]),
        "EstimatedCost": round(random.uniform(1000, 50000), 2),
        "EstimatedTime": round(random.uniform(5, 120), 2),
        "TimeUnit": "HOURS",
        "MaterialsRequired": [
            {
                "IDArticle": f"ART{str(random.randint(1,50)).zfill(4)}",
                "Description": f"Componente {i+1}",
                "QuantityNeeded": round(random.uniform(1, 100), 2),
                "QuantityAvailable": round(random.uniform(0, 100), 2),
                "Shortage": round(max(0, random.uniform(-50, 50)), 2)
            }
            for i in range(random.randint(3, 8))
        ],
        "CapacityRequired": {
            "MachineHours": round(random.uniform(10, 200), 2),
            "LaborHours": round(random.uniform(20, 300), 2)
        },
        "Bottlenecks": [
            f"Máquina {i+1}" for i in range(random.randint(0, 3))
        ],
        "RecommendedActions": [
            "Ordenar material faltante",
            "Asignar recursos adicionales",
            "Verificar disponibilidad de máquinas"
        ][:random.randint(1, 3)]
    }
