"""
Generador de datos mock extendidos para HIDROCONTA
Incluye: Órdenes de Fabricación, Estructuras, Compras
"""

import random
from datetime import date, timedelta
from typing import List, Dict, Any


def generate_mock_manufacturing_orders(count: int = 20) -> List[Dict[str, Any]]:
    """
    Generar Órdenes de Fabricación (OF) mock
    CPRManufacturingOrder + CPRMOTask + CPRMOMaterial
    """
    estados = ["PLANNED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]
    
    orders = []
    for i in range(1, count + 1):
        order_id = f"OF{i:05d}"
        start_date = date.today() - timedelta(days=random.randint(0, 30))
        end_date = start_date + timedelta(days=random.randint(5, 20))
        status = random.choice(estados)
        quantity = random.randint(10, 200)
        produced = 0 if status == "PLANNED" else random.randint(0, quantity)
        
        # Tareas de la OF
        tasks = [
            {
                "task_id": f"{order_id}-T001",
                "task_name": "Preparación",
                "status": "COMPLETED" if status != "PLANNED" else "PLANNED",
                "progress": 100 if status != "PLANNED" else 0
            },
            {
                "task_id": f"{order_id}-T002",
                "task_name": "Montaje",
                "status": status,
                "progress": int((produced / quantity) * 100) if quantity > 0 else 0,
                "materials": [
                    {
                        "material_id": f"MAT{random.randint(1, 50):03d}",
                        "description": f"Material {random.choice(['A', 'B', 'C'])}",
                        "quantity_required": random.randint(1, 10),
                        "quantity_consumed": random.randint(0, 10)
                    }
                    for _ in range(random.randint(2, 5))
                ]
            },
            {
                "task_id": f"{order_id}-T003",
                "task_name": "Control Calidad",
                "status": "COMPLETED" if status == "COMPLETED" else "PLANNED",
                "progress": 100 if status == "COMPLETED" else 0
            }
        ]
        
        order = {
            "order_id": order_id,
            "article_code": f"PROD-{i:04d}",
            "description": f"Producto Fabricado {i}",
            "quantity": quantity,
            "produced_qty": produced,
            "pending_qty": quantity - produced,
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "status": status,
            "priority": random.choice(["HIGH", "NORMAL", "LOW"]),
            "tasks": tasks
        }
        orders.append(order)
    
    return orders


def generate_mock_structures(count: int = 30) -> List[Dict[str, Any]]:
    """
    Generar Estructuras de Producto (BOM) mock
    CPRStructure + CPRTask + CPRMaterial
    """
    structures = []
    
    for i in range(1, count + 1):
        version = f"V{random.randint(1, 3)}"
        is_active = version == "V1"  # Solo V1 está activa
        
        # Tareas de la estructura
        tasks = [
            {
                "task_id": f"STRUCT{i:03d}-T001",
                "task_name": "Preparación",
                "sequence": 1
            },
            {
                "task_id": f"STRUCT{i:03d}-T002",
                "task_name": "Montaje",
                "sequence": 2,
                "materials": [
                    {
                        "material_id": f"MAT{random.randint(1, 50):03d}",
                        "description": f"Componente {chr(65 + j)}",
                        "quantity": random.uniform(0.5, 5),
                        "unit": random.choice(["UND", "KG", "M", "L"])
                    }
                    for j in range(random.randint(3, 8))
                ]
            },
            {
                "task_id": f"STRUCT{i:03d}-T003",
                "task_name": "Acabado",
                "sequence": 3
            }
        ]
        
        structure = {
            "structure_id": f"STRUCT{i:03d}",
            "article_code": f"PROD-{i:04d}",
            "description": f"Estructura Producto {i}",
            "version": version,
            "is_active": is_active,
            "valid_from": (date.today() - timedelta(days=random.randint(30, 365))).isoformat(),
            "valid_to": None if is_active else (date.today() + timedelta(days=365)).isoformat(),
            "tasks": tasks
        }
        structures.append(structure)
    
    return structures


def generate_mock_purchase_orders(count: int = 25) -> List[Dict[str, Any]]:
    """
    Generar Pedidos de Compra mock
    PUROrder + PUROrderLineSL
    """
    suppliers = [
        {"id": "SUP001", "name": "Proveedor Alpha S.L."},
        {"id": "SUP002", "name": "Suministros Beta"},
        {"id": "SUP003", "name": "Industrias Gamma"},
        {"id": "SUP004", "name": "Comercial Delta"}
    ]
    
    estados = ["PENDING", "CONFIRMED", "PARTIAL", "RECEIVED"]
    
    orders = []
    for i in range(1, count + 1):
        supplier = random.choice(suppliers)
        order_date = date.today() - timedelta(days=random.randint(1, 60))
        expected_date = order_date + timedelta(days=random.randint(7, 30))
        confirmed_shipment = random.choice([True, False])
        reception_date = expected_date if confirmed_shipment else None
        status = random.choice(estados)
        
        # Líneas del pedido
        lines = []
        for j in range(1, random.randint(2, 6) + 1):
            quantity = random.randint(10, 500)
            received = 0
            if status == "RECEIVED":
                received = quantity
            elif status == "PARTIAL":
                received = random.randint(1, quantity - 1)
            
            line = {
                "line_id": f"PCOMP{i:05d}-L{j:02d}",
                "article_code": f"MAT-{random.randint(1, 100):03d}",
                "description": f"Material de Compra {random.choice(['A', 'B', 'C'])}",
                "quantity": quantity,
                "received_qty": received,
                "pending_qty": quantity - received,
                "unit_price": round(random.uniform(5, 100), 2),
                "total": round(quantity * random.uniform(5, 100), 2)
            }
            lines.append(line)
        
        order = {
            "order_id": f"PCOMP{i:05d}",
            "supplier_id": supplier["id"],
            "supplier_name": supplier["name"],
            "order_date": order_date.isoformat(),
            "expected_date": expected_date.isoformat(),
            "confirmed_shipment": confirmed_shipment,
            "reception_date": reception_date.isoformat() if reception_date else None,
            "status": status,
            "total_amount": sum(line["total"] for line in lines),
            "lines": lines
        }
        orders.append(order)
    
    return orders


def calculate_product_feasibility(
    article_code: str,
    quantity: int,
    structures: List[Dict],
    stock_balance: Dict
) -> Dict[str, Any]:
    """
    Calcular factibilidad de fabricación de un producto
    Para la CALCULADORA
    """
    # Buscar estructura del artículo
    structure = next(
        (s for s in structures if s["article_code"] == article_code and s["is_active"]),
        None
    )
    
    if not structure:
        return {
            "feasible": False,
            "reason": "No se encontró estructura activa para este artículo",
            "missing_materials": []
        }
    
    # Extraer materiales de la tarea "Montaje"
    montaje_task = next(
        (t for t in structure["tasks"] if t["task_name"] == "Montaje"),
        None
    )
    
    if not montaje_task or "materials" not in montaje_task:
        return {
            "feasible": True,
            "reason": "No requiere materiales",
            "missing_materials": []
        }
    
    # Verificar disponibilidad de cada material
    missing = []
    for material in montaje_task["materials"]:
        required_qty = material["quantity"] * quantity
        available = stock_balance.get(material["material_id"], 0)
        
        if available < required_qty:
            missing.append({
                "material_id": material["material_id"],
                "description": material["description"],
                "required": required_qty,
                "available": available,
                "missing": required_qty - available
            })
    
    if missing:
        return {
            "feasible": False,
            "reason": f"Faltan {len(missing)} materiales",
            "missing_materials": missing
        }
    
    return {
        "feasible": True,
        "reason": "Todos los materiales disponibles",
        "missing_materials": []
    }
