"""Generador de datos mock para testing"""

from datetime import date, timedelta
import random
from typing import List, Dict, Any


def generate_mock_warehouses() -> List[Dict[str, Any]]:
    """Generar almacenes mock"""
    return [
        {
            "warehouse_id": "WH001",
            "warehouse_code": "ALM-CENTRAL",
            "warehouse_name": "Almacén Central",
            "location": "Madrid",
            "capacity": 10000,
            "active": True
        },
        {
            "warehouse_id": "WH002",
            "warehouse_code": "ALM-NORTE",
            "warehouse_name": "Almacén Norte",
            "location": "Barcelona",
            "capacity": 7500,
            "active": True
        },
        {
            "warehouse_id": "WH003",
            "warehouse_code": "ALM-SUR",
            "warehouse_name": "Almacén Sur",
            "location": "Sevilla",
            "capacity": 5000,
            "active": True
        }
    ]


def generate_mock_articles(count: int = 50) -> List[Dict[str, Any]]:
    """Generar artículos mock"""
    families = ["Electrónica", "Mecánica", "Química", "Textil", "Metalúrgia"]
    categories = ["A", "B", "C"]
    
    # Categorías jerárquicas A1, A2, A3
    categorias_a1 = ["Materia Prima", "Producto Semi-elaborado", "Producto Terminado", "Material Auxiliar"]
    categorias_a2 = ["Suministro Industrial", "Componente Electrónico", "Material Construcción", "Herramienta"]
    categorias_a3 = ["Alta Rotación", "Media Rotación", "Baja Rotación", "Stock Estratégico"]
    
    articles = []

    for i in range(1, count + 1):
        cat_a1 = random.choice(categorias_a1)
        cat_a2 = random.choice(categorias_a2)
        cat_a3 = random.choice(categorias_a3)
        
        article = {
            "article_id": f"ART{i:04d}",
            "article_code": f"PRD-{i:04d}",
            "description": f"Producto {i} - {random.choice(families)}",
            "family": random.choice(families),
            "category": random.choice(categories),
            
            # Categorías jerárquicas
            "id_attribute1": f"A1-{categorias_a1.index(cat_a1)+1:02d}",
            "id_attribute2": f"A2-{categorias_a2.index(cat_a2)+1:02d}",
            "id_attribute3": f"A3-{categorias_a3.index(cat_a3)+1:02d}",
            "categoria_a1": cat_a1,
            "categoria_a2": cat_a2,
            "categoria_a3": cat_a3,
            
            "unit_price": round(random.uniform(10, 500), 2),
            "lead_time": random.randint(1, 30),
            "safety_stock": random.randint(10, 100),
            "reorder_point": random.randint(20, 150),
            "active": True
        }
        articles.append(article)

    return articles


def generate_mock_stock(articles: List[Dict], warehouses: List[Dict]) -> List[Dict[str, Any]]:
    """Generar stock mock"""
    stocks = []
    stock_id = 1

    for article in articles:
        for warehouse in warehouses:
            if random.random() > 0.3:  # 70% de probabilidad de tener stock
                stock = {
                    "stock_id": f"STK{stock_id:05d}",
                    "warehouse_id": warehouse["warehouse_id"],
                    "article_id": article["article_id"],
                    "quantity": random.randint(0, 500),
                    "reserved_qty": 0,
                    "available_qty": 0
                }
                stock["available_qty"] = stock["quantity"] - stock["reserved_qty"]
                stocks.append(stock)
                stock_id += 1

    return stocks


def generate_mock_purchase_orders(articles: List[Dict], count: int = 30) -> tuple:
    """Generar pedidos de compra mock"""
    statuses = ["PENDING", "CONFIRMED", "RECEIVED"]
    suppliers = [
        {"id": "SUP001", "name": "Proveedor Alpha"},
        {"id": "SUP002", "name": "Proveedor Beta"},
        {"id": "SUP003", "name": "Proveedor Gamma"},
        {"id": "SUP004", "name": "Proveedor Delta"}
    ]

    headers = []
    lines = []
    line_id = 1

    for i in range(1, count + 1):
        supplier = random.choice(suppliers)
        order_date = date.today() - timedelta(days=random.randint(1, 60))
        expected_date = order_date + timedelta(days=random.randint(5, 30))
        status = random.choice(statuses)

        header = {
            "order_id": f"PC{i:05d}",
            "supplier_id": supplier["id"],
            "supplier_name": supplier["name"],
            "order_date": order_date.isoformat(),
            "expected_date": expected_date.isoformat(),
            "status": status,
            "total_amount": 0
        }

        # Generar 1-5 líneas por pedido
        num_lines = random.randint(1, 5)
        order_total = 0

        for _ in range(num_lines):
            article = random.choice(articles)
            quantity = random.randint(10, 200)
            unit_price = article["unit_price"]
            line_total = quantity * unit_price
            order_total += line_total

            line = {
                "line_id": f"PCL{line_id:06d}",
                "order_id": header["order_id"],
                "article_id": article["article_id"],
                "article_code": article["article_code"],
                "description": article["description"],
                "quantity": quantity,
                "unit_price": unit_price,
                "line_total": line_total,
                "expected_date": expected_date.isoformat(),
                "received_qty": quantity if status == "RECEIVED" else 0,
                "status": status
            }
            lines.append(line)
            line_id += 1

        header["total_amount"] = order_total
        headers.append(header)

    return headers, lines


def generate_mock_sales_orders(articles: List[Dict], count: int = 40) -> tuple:
    """Generar pedidos de venta mock"""
    statuses = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"]
    priorities = ["HIGH", "NORMAL", "LOW"]
    tipos_pedido = ["obra", "dia/dia"]
    customers = [
        {"id": "CLI001", "name": "Construcciones Omega S.L."},
        {"id": "CLI002", "name": "Industrias Sigma S.A."},
        {"id": "CLI003", "name": "Comercial Theta"},
        {"id": "CLI004", "name": "Grupo Kappa"}
    ]
    
    comerciales = [
        {"first_name": "Carlos", "last_name": "García"},
        {"first_name": "Ana", "last_name": "Martínez"},
        {"first_name": "Luis", "last_name": "Fernández"},
        {"first_name": "María", "last_name": "López"}
    ]

    headers = []
    lines = []
    line_id = 1

    for i in range(1, count + 1):
        customer = random.choice(customers)
        comercial = random.choice(comerciales)
        order_date = date.today() - timedelta(days=random.randint(1, 45))
        delivery_date = order_date + timedelta(days=random.randint(3, 21))
        status = random.choice(statuses)
        priority = random.choice(priorities)
        tipo_pedido = random.choice(tipos_pedido)

        header = {
            "order_id": f"PV{i:05d}",
            "customer_id": customer["id"],
            "customer_name": customer["name"],
            "order_date": order_date.isoformat(),
            "delivery_date": delivery_date.isoformat(),
            "status": status,
            "priority": priority,
            "tipo_pedido": tipo_pedido,
            "total_amount": 0,
            "nombre_empresa": customer["name"],
            "comercial_nombre": comercial["first_name"],
            "comercial_apellido": comercial["last_name"]
        }

        num_lines = random.randint(1, 5)
        order_total = 0

        for _ in range(num_lines):
            article = random.choice(articles)
            quantity = random.randint(5, 100)
            unit_price = article["unit_price"] * 1.3  # Margen de venta
            line_total = quantity * unit_price
            order_total += line_total

            line = {
                "line_id": f"PVL{line_id:06d}",
                "order_id": header["order_id"],
                "article_id": article["article_id"],
                "article_code": article["article_code"],
                "description": article["description"],
                "quantity": quantity,
                "unit_price": unit_price,
                "line_total": line_total,
                "shipped_qty": quantity if status in ["SHIPPED", "DELIVERED"] else 0,
                "status": status
            }
            lines.append(line)
            line_id += 1

        header["total_amount"] = order_total
        headers.append(header)

    return headers, lines


def generate_mock_manufacturing_orders(articles: List[Dict], count: int = 20) -> List[Dict[str, Any]]:
    """Generar órdenes de fabricación mock"""
    statuses = ["PLANNED", "IN_PROGRESS", "COMPLETED"]
    orders = []

    for i in range(1, count + 1):
        article = random.choice(articles)
        start_date = date.today() - timedelta(days=random.randint(1, 30))
        end_date = start_date + timedelta(days=random.randint(5, 20))
        status = random.choice(statuses)

        order = {
            "fab_order_id": f"OF{i:05d}",
            "article_id": article["article_id"],
            "article_code": article["article_code"],
            "description": article["description"],
            "quantity": random.randint(50, 300),
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "status": status,
            "progress": random.randint(0, 100) if status == "IN_PROGRESS" else (100 if status == "COMPLETED" else 0),
            "warehouse_id": "WH001"
        }
        orders.append(order)

    return orders