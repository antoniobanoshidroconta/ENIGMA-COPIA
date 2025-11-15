"""Order Tracking Endpoints - Seguimiento detallado de pedidos"""

from fastapi import APIRouter, HTTPException, Query, Body
from typing import Dict, Any, List, Optional
import logging
from datetime import date, datetime, timezone, timedelta
import random
from ..models.order_tracking import (
    OrderTrackingDetail,
    OrderLineTracking,
    OrderShipment,
    OrderStatusHistory,
    LineStatus,
    ManagerInfo
)
from .kpis import get_mock_data

logger = logging.getLogger(__name__)
router = APIRouter()

# Gestores disponibles
MANAGERS = [
    {"manager_id": "MGR001", "manager_name": "Carlos García", "email": "carlos.garcia@enigma.com", "department": "Producción"},
    {"manager_id": "MGR002", "manager_name": "Ana Martínez", "email": "ana.martinez@enigma.com", "department": "Logística"},
    {"manager_id": "MGR003", "manager_name": "Luis Fernández", "email": "luis.fernandez@enigma.com", "department": "Comercial"},
    {"manager_id": "MGR004", "manager_name": "María López", "email": "maria.lopez@enigma.com", "department": "Administración"},
]


def generate_line_tracking(order_line: dict, stocks: List[dict], articles: List[dict]) -> dict:
    """Generar seguimiento detallado de una línea"""
    
    # Obtener info del artículo
    article = next((a for a in articles if a["article_id"] == order_line["article_id"]), None)
    
    # Calcular stock disponible
    available_stock = sum(
        stock["available_qty"] 
        for stock in stocks 
        if stock["article_id"] == order_line["article_id"]
    )
    
    quantity_ordered = order_line["quantity"]
    quantity_shipped = order_line.get("shipped_qty", 0)
    quantity_pending = quantity_ordered - quantity_shipped
    
    # Determinar estado basado en múltiples factores
    if quantity_shipped >= quantity_ordered:
        status = LineStatus.COMPLETED
        block_reason = None
    elif quantity_shipped > 0:
        status = LineStatus.PARTIAL_SHIPPED
        block_reason = None
    elif available_stock < quantity_pending:
        status = LineStatus.PENDING_STOCK
        block_reason = f"Stock insuficiente: disponible {available_stock}, necesario {quantity_pending}"
    elif random.random() < 0.1:  # 10% requiere configuración
        status = LineStatus.PENDING_CONFIG
        block_reason = "Requiere datos de configuración del cliente"
    elif random.random() < 0.05:  # 5% parado por admin
        status = LineStatus.ADMIN_HOLD
        block_reason = "En revisión administrativa por excepción de precio"
    else:
        status = LineStatus.IN_PROCESS
        block_reason = None
    
    # Asignar gestor aleatorio
    manager = random.choice(MANAGERS)
    
    # Calcular fecha esperada
    expected_ship_date = date.today() + timedelta(days=random.randint(1, 15))
    
    return {
        "line_id": order_line["line_id"],
        "order_id": order_line["order_id"],
        "article_id": order_line["article_id"],
        "article_code": order_line["article_code"],
        "description": order_line["description"],
        "quantity_ordered": quantity_ordered,
        "quantity_shipped": quantity_shipped,
        "quantity_pending": quantity_pending,
        "status": status,
        "assigned_manager": manager["manager_id"],
        "manager_name": manager["manager_name"],
        "block_reason": block_reason,
        "notes": None,
        "available_stock": available_stock,
        "stock_location": "ALM-CENTRAL" if available_stock > 0 else None,
        "expected_ship_date": expected_ship_date.isoformat(),
        "last_update": datetime.now(timezone.utc).isoformat(),
        "requires_config": status == LineStatus.PENDING_CONFIG,
        "config_completed": False,
        "config_data": None
    }


def generate_shipments(order_lines: List[dict]) -> List[dict]:
    """Generar envíos parciales para líneas"""
    shipments = []
    shipment_id = 1
    
    for line in order_lines:
        if line["quantity_shipped"] > 0:
            # Simular 1-3 envíos parciales
            remaining = line["quantity_shipped"]
            num_shipments = random.randint(1, min(3, int(remaining / 10) + 1))
            
            for i in range(num_shipments):
                qty = remaining / num_shipments if i < num_shipments - 1 else remaining
                remaining -= qty
                
                shipments.append({
                    "shipment_id": f"SHP{shipment_id:05d}",
                    "line_id": line["line_id"],
                    "quantity": round(qty, 2),
                    "shipment_date": (date.today() - timedelta(days=random.randint(1, 10))).isoformat(),
                    "tracking_number": f"TRK{random.randint(100000, 999999)}",
                    "carrier": random.choice(["DHL", "UPS", "FedEx", "Correos"]),
                    "notes": None
                })
                shipment_id += 1
    
    return shipments


def generate_history(order_id: str, lines: List[dict]) -> List[dict]:
    """Generar historial de cambios"""
    history = []
    history_id = 1
    
    # Historial de creación del pedido
    history.append({
        "history_id": f"HIST{history_id:06d}",
        "order_id": order_id,
        "line_id": None,
        "previous_status": "NONE",
        "new_status": "PENDING",
        "changed_by": "Sistema",
        "change_date": (datetime.now(timezone.utc) - timedelta(days=random.randint(5, 30))).isoformat(),
        "reason": "Creación de pedido",
        "notes": "Pedido creado desde portal web"
    })
    history_id += 1
    
    # Historial por línea
    for line in lines[:3]:  # Primeras 3 líneas
        if line["status"] != LineStatus.IN_PROCESS:
            history.append({
                "history_id": f"HIST{history_id:06d}",
                "order_id": order_id,
                "line_id": line["line_id"],
                "previous_status": "IN_PROCESS",
                "new_status": line["status"],
                "changed_by": line["manager_name"],
                "change_date": (datetime.now(timezone.utc) - timedelta(hours=random.randint(1, 48))).isoformat(),
                "reason": line["block_reason"] or "Cambio de estado",
                "notes": None
            })
            history_id += 1
    
    return history


@router.get("/order_tracking/{order_id}")
async def get_order_tracking(order_id: str) -> Dict[str, Any]:
    """
    Obtener seguimiento detallado de un pedido específico
    """
    try:
        data = get_mock_data()
        
        # Buscar pedido
        order = next(
            (o for o in data["sales_headers"] if o["order_id"] == order_id),
            None
        )
        
        if not order:
            raise HTTPException(status_code=404, detail=f"Pedido {order_id} no encontrado")
        
        # Obtener líneas del pedido
        order_lines = [
            line for line in data["sales_lines"]
            if line["order_id"] == order_id
        ]
        
        if not order_lines:
            raise HTTPException(status_code=404, detail=f"No se encontraron líneas para el pedido {order_id}")
        
        # Generar seguimiento por línea
        lines_tracking = [
            generate_line_tracking(line, data["stocks"], data["articles"])
            for line in order_lines
        ]
        
        # Generar envíos
        shipments = generate_shipments(order_lines)
        
        # Generar historial
        history = generate_history(order_id, lines_tracking)
        
        # Calcular estado general
        total_lines = len(lines_tracking)
        completed_lines = sum(1 for l in lines_tracking if l["status"] == LineStatus.COMPLETED)
        completion_percentage = (completed_lines / total_lines * 100) if total_lines > 0 else 0
        
        # Determinar estado general
        if completion_percentage == 100:
            overall_status = "COMPLETED"
        elif completion_percentage > 0:
            overall_status = "PARTIAL"
        elif any(l["status"] == LineStatus.ADMIN_HOLD for l in lines_tracking):
            overall_status = "ON_HOLD"
        elif any(l["status"] == LineStatus.PENDING_STOCK for l in lines_tracking):
            overall_status = "STOCK_ISSUE"
        else:
            overall_status = "IN_PROCESS"
        
        # Generar alertas
        alerts = []
        requires_attention = False
        
        for line in lines_tracking:
            if line["status"] == LineStatus.PENDING_STOCK:
                alerts.append(f"Línea {line['line_id']}: Falta de stock para {line['article_code']}")
                requires_attention = True
            elif line["status"] == LineStatus.PENDING_CONFIG:
                alerts.append(f"Línea {line['line_id']}: Requiere configuración del cliente")
                requires_attention = True
            elif line["status"] == LineStatus.ADMIN_HOLD:
                alerts.append(f"Línea {line['line_id']}: Bloqueado por administración")
                requires_attention = True
        
        # Construir respuesta
        tracking_detail = {
            "order_id": order["order_id"],
            "customer_id": order["customer_id"],
            "customer_name": order["customer_name"],
            "order_date": order["order_date"],
            "delivery_date": order["delivery_date"],
            "priority": order["priority"],
            "total_amount": order["total_amount"],
            "overall_status": overall_status,
            "completion_percentage": round(completion_percentage, 2),
            "lines": lines_tracking,
            "shipments": shipments,
            "history": history,
            "alerts": alerts,
            "requires_attention": requires_attention
        }
        
        return {
            "success": True,
            "data": tracking_detail
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error en order tracking: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/orders_list")
async def get_orders_list(
    status: Optional[str] = Query(None, description="Filtrar por estado"),
    customer: Optional[str] = Query(None, description="Filtrar por cliente"),
    requires_attention: Optional[bool] = Query(None, description="Solo pedidos que requieren atención")
) -> Dict[str, Any]:
    """
    Listar todos los pedidos con resumen de estado
    """
    try:
        data = get_mock_data()
        orders_summary = []
        
        for order in data["sales_headers"]:
            # Obtener líneas
            order_lines = [
                line for line in data["sales_lines"]
                if line["order_id"] == order["order_id"]
            ]
            
            if not order_lines:
                continue
            
            # Calcular métricas básicas
            total_lines = len(order_lines)
            total_qty = sum(l["quantity"] for l in order_lines)
            shipped_qty = sum(l["shipped_qty"] for l in order_lines)
            completion = (shipped_qty / total_qty * 100) if total_qty > 0 else 0
            
            # Aplicar filtros
            if customer and customer.lower() not in order["customer_name"].lower():
                continue
            
            orders_summary.append({
                "order_id": order["order_id"],
                "customer_name": order["customer_name"],
                "order_date": order["order_date"],
                "delivery_date": order["delivery_date"],
                "status": order["status"],
                "priority": order["priority"],
                "total_lines": total_lines,
                "completion_percentage": round(completion, 2),
                "total_amount": order["total_amount"],
                "requires_attention": completion < 50 and order["status"] != "DELIVERED"
            })
        
        return {
            "success": True,
            "data": {
                "total_orders": len(orders_summary),
                "orders": orders_summary
            }
        }
        
    except Exception as e:
        logger.error(f"Error listando pedidos: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/order_tracking/{order_id}/line/{line_id}/status")
async def update_line_status(
    order_id: str,
    line_id: str,
    new_status: str = Body(..., embed=True),
    reason: Optional[str] = Body(None, embed=True),
    notes: Optional[str] = Body(None, embed=True),
    changed_by: str = Body("Sistema", embed=True)
) -> Dict[str, Any]:
    """
    Actualizar estado de una línea de pedido
    """
    try:
        logger.info(f"Actualizando línea {line_id} del pedido {order_id} a estado {new_status}")
        
        # En producción, esto actualizaría la base de datos
        return {
            "success": True,
            "message": "Estado actualizado correctamente",
            "data": {
                "order_id": order_id,
                "line_id": line_id,
                "new_status": new_status,
                "reason": reason,
                "notes": notes,
                "changed_by": changed_by,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        }
        
    except Exception as e:
        logger.error(f"Error actualizando estado: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/order_tracking/{order_id}/line/{line_id}/manager")
async def assign_manager(
    order_id: str,
    line_id: str,
    manager_id: str = Body(..., embed=True)
) -> Dict[str, Any]:
    """
    Asignar gestor a una línea de pedido
    """
    try:
        manager = next((m for m in MANAGERS if m["manager_id"] == manager_id), None)
        
        if not manager:
            raise HTTPException(status_code=404, detail="Gestor no encontrado")
        
        logger.info(f"Asignando gestor {manager['manager_name']} a línea {line_id}")
        
        return {
            "success": True,
            "message": "Gestor asignado correctamente",
            "data": {
                "order_id": order_id,
                "line_id": line_id,
                "manager_id": manager_id,
                "manager_name": manager["manager_name"],
                "assigned_at": datetime.now(timezone.utc).isoformat()
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error asignando gestor: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/managers")
async def get_managers() -> Dict[str, Any]:
    """
    Obtener lista de gestores disponibles
    """
    return {
        "success": True,
        "data": {
            "managers": MANAGERS
        }
    }