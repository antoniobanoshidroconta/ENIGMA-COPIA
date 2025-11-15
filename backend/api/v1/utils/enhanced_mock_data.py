"""Generador de datos mock mejorados con tipos de pedido y categorías"""

from datetime import date, timedelta
import random
from typing import List, Dict, Any


def generate_mock_clientes(count: int = 20) -> List[Dict[str, Any]]:
    """Generar clientes mock"""
    cities = ["Madrid", "Barcelona", "Valencia", "Sevilla", "Bilbao", "Málaga", "Zaragoza"]
    client_types = ["VIP", "STANDARD", "OCCASIONAL"]
    payment_terms = ["30 días", "60 días", "90 días", "Contado"]
    
    clientes = []
    for i in range(1, count + 1):
        clientes.append({
            "client_id": f"CLI{i:03d}",
            "client_code": f"C-{i:04d}",
            "client_name": f"Cliente {['Omega', 'Sigma', 'Theta', 'Kappa', 'Delta', 'Alpha', 'Beta', 'Gamma'][i % 8]} S.L.",
            "contact_person": f"Contacto {i}",
            "email": f"cliente{i}@empresa.com",
            "phone": f"+34 9{random.randint(10, 99)} {random.randint(100, 999)} {random.randint(100, 999)}",
            "address": f"Calle Principal {random.randint(1, 200)}",
            "city": random.choice(cities),
            "postal_code": f"{random.randint(10000, 99999)}",
            "country": "España",
            "tax_id": f"B{random.randint(10000000, 99999999)}",
            "payment_terms": random.choice(payment_terms),
            "credit_limit": random.randint(10000, 100000),
            "current_balance": random.randint(0, 50000),
            "client_type": random.choice(client_types),
            "active": True
        })
    
    return clientes


def generate_mock_comerciales(count: int = 8) -> List[Dict[str, Any]]:
    """Generar comerciales/vendedores mock"""
    areas = ["Norte", "Sur", "Centro", "Levante", "Internacional"]
    nombres = [
        "Luis Fernández", "María López", "Pedro Sánchez", "Laura García",
        "Javier Martínez", "Carmen Ruiz", "Antonio Torres", "Isabel Moreno"
    ]
    
    comerciales = []
    for i in range(count):
        comerciales.append({
            "comercial_id": f"COM{i+1:03d}",
            "comercial_code": f"V-{i+1:03d}",
            "full_name": nombres[i],
            "email": f"{nombres[i].lower().replace(' ', '.')}@hidroconta.com",
            "phone": f"+34 6{random.randint(10, 99)} {random.randint(100, 999)} {random.randint(100, 999)}",
            "area": random.choice(areas),
            "active_clients": random.randint(5, 30),
            "sales_ytd": random.randint(100000, 800000),
            "commission_rate": random.uniform(2.0, 5.0),
            "active": True
        })
    
    return comerciales


def generate_enhanced_articles(count: int = 50) -> List[Dict[str, Any]]:
    """Generar artículos con categorías detalladas"""
    families = ["Contadores", "Válvulas", "Sensores", "Actuadores", "Accesorios"]
    categories_abc = ["A", "B", "C"]
    subcategories = {
        "Contadores": ["Agua Fría", "Agua Caliente", "Chorro Único", "Chorro Múltiple", "Woltman"],
        "Válvulas": ["Compuerta", "Bola", "Mariposa", "Retención", "Regulación"],
        "Sensores": ["Presión", "Caudal", "Temperatura", "Nivel", "Calidad"],
        "Actuadores": ["Eléctrico", "Neumático", "Manual", "Motorizado"],
        "Accesorios": ["Bridas", "Racores", "Juntas", "Tornillería", "Filtros"]
    }
    
    articles = []
    for i in range(1, count + 1):
        family = random.choice(families)
        subcategory = random.choice(subcategories[family])
        
        article = {
            "article_id": f"ART{i:04d}",
            "article_code": f"HID-{family[:3].upper()}-{i:04d}",
            "description": f"{family} {subcategory} DN{random.choice([15, 20, 25, 32, 40, 50, 80, 100])}",
            "family": family,
            "subcategory": subcategory,
            "category_abc": random.choice(categories_abc),
            "unit_price": round(random.uniform(25, 850), 2),
            "lead_time": random.randint(3, 45),
            "safety_stock": random.randint(10, 100),
            "reorder_point": random.randint(20, 150),
            "supplier_code": f"PROV{random.randint(1, 10):02d}",
            "weight_kg": round(random.uniform(0.5, 25), 2),
            "active": True
        }
        articles.append(article)
    
    return articles


def generate_enhanced_sales_orders(articles: List[Dict], clientes: List[Dict], comerciales: List[Dict], count: int = 40) -> tuple:
    """Generar pedidos de venta con tipo de pedido (OBRA o DIA/DIA)"""
    statuses = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"]
    priorities = ["HIGH", "NORMAL", "LOW"]
    order_types = ["OBRA", "DIA/DIA"]  # Tipos de pedido
    
    headers = []
    lines = []
    line_id = 1
    
    for i in range(1, count + 1):
        cliente = random.choice(clientes)
        comercial = random.choice(comerciales)
        order_date = date.today() - timedelta(days=random.randint(1, 60))
        delivery_date = order_date + timedelta(days=random.randint(5, 30))
        status = random.choice(statuses)
        priority = random.choice(priorities)
        order_type = random.choice(order_types)
        
        header = {
            "order_id": f"PV{i:05d}",
            "customer_id": cliente["client_id"],
            "customer_name": cliente["client_name"],
            "customer_code": cliente["client_code"],
            "customer_contact": cliente["contact_person"],
            "customer_email": cliente["email"],
            "customer_phone": cliente["phone"],
            "customer_address": cliente["address"],
            "customer_city": cliente["city"],
            "customer_type": cliente["client_type"],
            "comercial_id": comercial["comercial_id"],
            "comercial_name": comercial["full_name"],
            "comercial_email": comercial["email"],
            "comercial_phone": comercial["phone"],
            "comercial_area": comercial["area"],
            "order_type": order_type,  # OBRA o DIA/DIA
            "order_date": order_date.isoformat(),
            "delivery_date": delivery_date.isoformat(),
            "status": status,
            "priority": priority,
            "total_amount": 0,
            "payment_terms": cliente["payment_terms"],
            "notes": f"Pedido tipo {order_type}" if order_type == "OBRA" else "Entrega inmediata"
        }
        
        num_lines = random.randint(1, 6)
        order_total = 0
        
        for _ in range(num_lines):
            article = random.choice(articles)
            quantity = random.randint(5, 150) if order_type == "OBRA" else random.randint(1, 20)
            unit_price = article["unit_price"] * 1.3
            line_total = quantity * unit_price
            order_total += line_total
            
            line = {
                "line_id": f"PVL{line_id:06d}",
                "order_id": header["order_id"],
                "article_id": article["article_id"],
                "article_code": article["article_code"],
                "description": article["description"],
                "family": article["family"],
                "subcategory": article["subcategory"],
                "quantity": quantity,
                "unit_price": unit_price,
                "line_total": line_total,
                "shipped_qty": quantity if status in ["SHIPPED", "DELIVERED"] else random.randint(0, quantity) if status == "CONFIRMED" else 0,
                "status": status
            }
            lines.append(line)
            line_id += 1
        
        header["total_amount"] = order_total
        headers.append(header)
    
    return headers, lines