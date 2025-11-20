"""Order Tracking Endpoints - Seguimiento detallado de pedidos por línea"""

from fastapi import APIRouter, HTTPException, Query, Body, UploadFile, File
from typing import Dict, Any, List, Optional
import logging
from datetime import date, datetime, timezone, timedelta
import random
import uuid
import csv
import io
from ..models.order_tracking import (
    OrderTrackingDetail,
    OrderLineTracking,
    OrderShipment,
    OrderStatusHistory,
    LineStatus,
    ManagerInfo,
    OrderSummary
)
from .kpis import get_mock_data

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache temporal para líneas partidas (en producción sería BD)
_split_lines_cache = {}

# Gestores por departamento
MANAGERS = [
    {"manager_id": "MGR001", "manager_name": "Carlos García", "email": "carlos.garcia@enigma.com", "department": "produccion", "role": "manager"},
    {"manager_id": "MGR002", "manager_name": "Ana Martínez", "email": "ana.martinez@enigma.com", "department": "logistica", "role": "supervisor"},
    {"manager_id": "MGR003", "manager_name": "Luis Fernández", "email": "luis.fernandez@enigma.com", "department": "comercial", "role": "manager"},
    {"manager_id": "MGR004", "manager_name": "María López", "email": "maria.lopez@enigma.com", "department": "administracion", "role": "coordinator"},
    {"manager_id": "MGR005", "manager_name": "Pedro Sánchez", "email": "pedro.sanchez@enigma.com", "department": "compras", "role": "manager"},
]

STATUS_LABELS = {
    LineStatus.PENDING_CONFIG: "Pendiente Configuración",
    LineStatus.PENDING_STOCK: "Pendiente Stock",
    LineStatus.PENDING_MATERIAL: "Pendiente Material",
    LineStatus.ADMIN_HOLD: "Bloqueado Admin",
    LineStatus.TECH_VALIDATION: "Validación Técnica",
    LineStatus.IN_PROCESS: "En Proceso",
    LineStatus.IN_PRODUCTION: "En Producción",
    LineStatus.READY_TO_SHIP: "Listo para Enviar",
    LineStatus.PARTIAL_SHIPPED: "Parcialmente Enviado",
    LineStatus.COMPLETED: "Completado",
    LineStatus.CANCELLED: "Cancelado"
}


def calculate_line_status(line: dict, stocks: List[dict], articles: List[dict]) -> Dict[str, Any]:
    """Calcular estado detallado de una línea"""
    
    article = next((a for a in articles if a["article_id"] == line["article_id"]), None)
    
    # Stock disponible
    available_stock = sum(
        stock.get("available_qty", 0)
        for stock in stocks
        if stock["article_id"] == line["article_id"]
    )
    
    reserved_stock = sum(
        stock.get("reserved_qty", 0)
        for stock in stocks
        if stock["article_id"] == line["article_id"]
    )
    
    quantity_ordered = line["quantity"]
    quantity_shipped = line.get("shipped_qty", 0)
    quantity_pending = quantity_ordered - quantity_shipped
    
    # Determinar estado
    is_blocked = False
    block_reason = None
    block_type = None
    
    if quantity_shipped >= quantity_ordered:
        status = LineStatus.COMPLETED
    elif quantity_shipped > 0:
        status = LineStatus.PARTIAL_SHIPPED
    else:
        # Simular diferentes casos de bloqueo
        rand = random.random()
        
        if available_stock < quantity_pending:
            status = LineStatus.PENDING_STOCK
            is_blocked = True
            block_reason = f"Stock insuficiente: disponible {available_stock:.0f}, necesario {quantity_pending:.0f}"
            block_type = "stock"
        elif rand < 0.08:  # 8% requiere configuración
            status = LineStatus.PENDING_CONFIG
            is_blocked = True
            block_reason = "Requiere datos de configuración del cliente"
            block_type = "config"
        elif rand < 0.12:  # 4% validación técnica
            status = LineStatus.TECH_VALIDATION
            is_blocked = True
            block_reason = "Pendiente validación de especificaciones técnicas"
            block_type = "technical"
        elif rand < 0.15:  # 3% parado por admin
            status = LineStatus.ADMIN_HOLD
            is_blocked = True
            block_reason = "En revisión administrativa por excepción de precio/descuento"
            block_type = "admin"
        elif rand < 0.18:  # 3% pendiente material
            status = LineStatus.PENDING_MATERIAL
            is_blocked = True
            block_reason = "Pendiente recepción de material específico del proveedor"
            block_type = "material"
        elif rand < 0.35:  # 17% en producción
            status = LineStatus.IN_PRODUCTION
        elif rand < 0.50:  # 15% listo para enviar
            status = LineStatus.READY_TO_SHIP
        else:  # 50% en proceso
            status = LineStatus.IN_PROCESS
    
    # Asignar gestor según departamento
    if status in [LineStatus.IN_PRODUCTION, LineStatus.PENDING_MATERIAL]:
        manager = next(m for m in MANAGERS if m["department"] == "produccion")
    elif status in [LineStatus.READY_TO_SHIP, LineStatus.PARTIAL_SHIPPED]:
        manager = next(m for m in MANAGERS if m["department"] == "logistica")
    elif status in [LineStatus.ADMIN_HOLD]:
        manager = next(m for m in MANAGERS if m["department"] == "administracion")
    elif status in [LineStatus.PENDING_STOCK, LineStatus.PENDING_MATERIAL]:
        manager = next(m for m in MANAGERS if m["department"] == "compras")
    else:
        manager = random.choice(MANAGERS)
    
    # Producción simulada
    production_progress = 0
    production_order_id = None
    if status == LineStatus.IN_PRODUCTION:
        production_progress = random.randint(10, 90)
        production_order_id = f"OF{random.randint(10000, 99999)}"
    elif status == LineStatus.COMPLETED:
        production_progress = 100
    
    return {
        "status": status,
        "status_label": STATUS_LABELS[status],
        "is_blocked": is_blocked,
        "block_reason": block_reason,
        "block_type": block_type,
        "available_stock": available_stock,
        "reserved_stock": reserved_stock,
        "quantity_pending": quantity_pending,
        "assigned_manager": manager["manager_id"],
        "manager_name": manager["manager_name"],
        "manager_department": manager["department"],
        "production_order_id": production_order_id,
        "production_progress": production_progress
    }


@router.get("/order_tracking/{order_id}")
async def get_order_tracking(order_id: str) -> Dict[str, Any]:
    """
    Obtener seguimiento detallado completo de un pedido
    Incluye estado por línea, envíos parciales, historial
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
        
        # Obtener líneas
        order_lines = [
            line for line in data["sales_lines"]
            if line["order_id"] == order_id
        ]
        
        if not order_lines:
            raise HTTPException(status_code=404, detail=f"No hay líneas para el pedido {order_id}")
        
        # Procesar cada línea
        lines_tracking = []
        line_number = 1
        
        for line in order_lines:
            status_info = calculate_line_status(line, data["stocks"], data["articles"])
            
            # Obtener categorías del artículo
            article = next((a for a in data["articles"] if a["article_id"] == line["article_id"]), None)
            categoria_a1 = article.get("categoria_a1") if article else None
            categoria_a2 = article.get("categoria_a2") if article else None
            categoria_a3 = article.get("categoria_a3") if article else None
            
            # Config items pendientes
            config_pending = []
            if status_info["status"] == LineStatus.PENDING_CONFIG:
                config_pending = ["Medidas exactas", "Material específico", "Acabado superficial"]
            
            line_track = {
                "line_id": line["line_id"],
                "order_id": order_id,
                "line_number": line_number,
                "article_id": line["article_id"],
                "article_code": line["article_code"],
                "description": line["description"],
                "categoria_a1": categoria_a1,
                "categoria_a2": categoria_a2,
                "categoria_a3": categoria_a3,
                "quantity_ordered": line["quantity"],
                "quantity_produced": line["quantity"] if status_info["production_progress"] == 100 else line["quantity"] * status_info["production_progress"] / 100,
                "quantity_shipped": line.get("shipped_qty", 0),
                "quantity_pending": status_info["quantity_pending"],
                "status": status_info["status"],
                "status_label": status_info["status_label"],
                "assigned_manager": status_info["assigned_manager"],
                "manager_name": status_info["manager_name"],
                "manager_department": status_info["manager_department"],
                "is_blocked": status_info["is_blocked"],
                "block_reason": status_info["block_reason"],
                "block_type": status_info["block_type"],
                "resolution_notes": None,
                "available_stock": status_info["available_stock"],
                "reserved_stock": status_info["reserved_stock"],
                "stock_location": "ALM-CENTRAL" if status_info["available_stock"] > 0 else None,
                "needs_purchase": status_info["available_stock"] < status_info["quantity_pending"],
                "production_order_id": status_info["production_order_id"],
                "production_progress": status_info["production_progress"],
                "estimated_production_date": (date.today() + timedelta(days=random.randint(5, 20))).isoformat() if status_info["status"] == LineStatus.IN_PRODUCTION else None,
                "expected_ship_date": (date.today() + timedelta(days=random.randint(1, 15))).isoformat(),
                "actual_ship_date": None,
                "last_update": datetime.now(timezone.utc).isoformat(),
                "requires_config": status_info["status"] == LineStatus.PENDING_CONFIG,
                "config_completed": False,
                "config_pending_items": config_pending,
                "technical_specs": None,
                "has_technical_issues": status_info["status"] == LineStatus.TECH_VALIDATION,
                "technical_notes": "Requiere revisión de tolerancias" if status_info["status"] == LineStatus.TECH_VALIDATION else None
            }
            
            lines_tracking.append(line_track)
            line_number += 1
        
        # Generar envíos
        shipments = []
        shipment_id = 1
        for line_track in lines_tracking:
            if line_track["quantity_shipped"] > 0:
                # Simular envíos parciales
                remaining = line_track["quantity_shipped"]
                num_shipments = random.randint(1, 2)
                
                for i in range(num_shipments):
                    qty = remaining / num_shipments
                    shipments.append({
                        "shipment_id": f"SHP{shipment_id:05d}",
                        "order_id": order_id,
                        "line_id": line_track["line_id"],
                        "line_number": line_track["line_number"],
                        "article_code": line_track["article_code"],
                        "quantity": round(qty, 2),
                        "shipment_date": (date.today() - timedelta(days=random.randint(1, 10))).isoformat(),
                        "shipment_type": "partial" if i < num_shipments - 1 else "complete",
                        "tracking_number": f"TRK{random.randint(100000, 999999)}",
                        "carrier": random.choice(["DHL", "UPS", "FedEx", "SEUR", "MRW"]),
                        "warehouse_origin": "ALM-CENTRAL",
                        "delivery_address": f"C/ Cliente {random.randint(1, 100)}, Madrid",
                        "notes": None,
                        "created_by": "Sistema",
                        "created_at": datetime.now(timezone.utc).isoformat()
                    })
                    shipment_id += 1
        
        # Generar historial
        history = []
        history_id = 1
        
        # Evento de creación
        history.append({
            "history_id": f"HIST{history_id:06d}",
            "order_id": order_id,
            "line_id": None,
            "line_number": None,
            "event_type": "status_change",
            "previous_value": "NONE",
            "new_value": "PENDING",
            "changed_by": "Sistema",
            "change_date": (datetime.now(timezone.utc) - timedelta(days=random.randint(10, 30))).isoformat(),
            "reason": "Creación de pedido",
            "notes": "Pedido recibido desde portal web"
        })
        history_id += 1
        
        # Eventos por línea (mostrar cambios importantes)
        for line_track in lines_tracking[:5]:  # Primeras 5 líneas
            if line_track["is_blocked"]:
                history.append({
                    "history_id": f"HIST{history_id:06d}",
                    "order_id": order_id,
                    "line_id": line_track["line_id"],
                    "line_number": line_track["line_number"],
                    "event_type": "block",
                    "previous_value": "IN_PROCESS",
                    "new_value": line_track["status"],
                    "changed_by": line_track["manager_name"],
                    "change_date": (datetime.now(timezone.utc) - timedelta(hours=random.randint(2, 72))).isoformat(),
                    "reason": line_track["block_reason"],
                    "notes": None
                })
                history_id += 1
            
            # Asignación de gestor
            history.append({
                "history_id": f"HIST{history_id:06d}",
                "order_id": order_id,
                "line_id": line_track["line_id"],
                "line_number": line_track["line_number"],
                "event_type": "assignment",
                "previous_value": None,
                "new_value": line_track["manager_name"],
                "changed_by": "Sistema",
                "change_date": (datetime.now(timezone.utc) - timedelta(days=random.randint(5, 15))).isoformat(),
                "reason": f"Asignado a {line_track['manager_department']}",
                "notes": None
            })
            history_id += 1
        
        # Calcular métricas
        total_lines = len(lines_tracking)
        completed_lines = sum(1 for l in lines_tracking if l["status"] == LineStatus.COMPLETED)
        blocked_lines = sum(1 for l in lines_tracking if l["is_blocked"])
        in_process_lines = sum(1 for l in lines_tracking if l["status"] in [LineStatus.IN_PROCESS, LineStatus.IN_PRODUCTION])
        
        completion_percentage = (completed_lines / total_lines * 100) if total_lines > 0 else 0
        
        # Estado general
        if completion_percentage == 100:
            overall_status = "COMPLETED"
            overall_status_label = "Completado"
        elif blocked_lines > 0:
            overall_status = "BLOCKED"
            overall_status_label = "Con Bloqueos"
        elif completion_percentage > 0:
            overall_status = "PARTIAL"
            overall_status_label = "Parcialmente Completado"
        else:
            overall_status = "IN_PROCESS"
            overall_status_label = "En Proceso"
        
        # Alertas
        alerts = []
        attention_reasons = []
        for line in lines_tracking:
            if line["is_blocked"]:
                alerts.append({
                    "type": "error",
                    "line_number": line["line_number"],
                    "article_code": line["article_code"],
                    "message": line["block_reason"],
                    "block_type": line["block_type"]
                })
                attention_reasons.append(f"Línea {line['line_number']}: {line['block_type']}")
        
        requires_attention = len(alerts) > 0
        
        # Días hasta entrega
        delivery_date_obj = datetime.fromisoformat(order["delivery_date"]).date() if isinstance(order["delivery_date"], str) else order["delivery_date"]
        days_until_delivery = (delivery_date_obj - date.today()).days
        
        tracking_detail = {
            "order_id": order["order_id"],
            "order_number": order["order_id"],  # En producción usar número real
            "customer_id": order["customer_id"],
            "customer_name": order["customer_name"],
            "order_date": order["order_date"],
            "delivery_date": order["delivery_date"],
            "confirmed_delivery_date": None,
            "priority": order["priority"],
            "tipo_pedido": order.get("tipo_pedido", "dia/dia"),
            "total_amount": order["total_amount"],
            "nombre_empresa": order.get("nombre_empresa", order["customer_name"]),
            "comercial_nombre": order.get("comercial_nombre"),
            "comercial_apellido": order.get("comercial_apellido"),
            "overall_status": overall_status,
            "overall_status_label": overall_status_label,
            "completion_percentage": round(completion_percentage, 2),
            "total_lines": total_lines,
            "completed_lines": completed_lines,
            "blocked_lines": blocked_lines,
            "in_process_lines": in_process_lines,
            "lines": lines_tracking,
            "shipments": shipments,
            "history": history,
            "alerts": alerts,
            "requires_attention": requires_attention,
            "attention_reasons": attention_reasons,
            "internal_notes": "Pedido prioritario, requiere seguimiento estrecho" if order["priority"] == "HIGH" else None,
            "customer_notes": None,
            "commercial_manager": "Luis Fernández",
            "production_manager": "Carlos García",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=random.randint(10, 30))).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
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
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    requires_attention: Optional[bool] = Query(None),
    customer: Optional[str] = Query(None)
) -> Dict[str, Any]:
    """
    Lista de pedidos con resumen de estado
    """
    try:
        data = get_mock_data()
        orders_summary = []
        
        for order in data["sales_headers"]:
            order_lines = [l for l in data["sales_lines"] if l["order_id"] == order["order_id"]]
            
            if not order_lines:
                continue
            
            # Calcular métricas
            total_qty = sum(l["quantity"] for l in order_lines)
            shipped_qty = sum(l.get("shipped_qty", 0) for l in order_lines)
            completion = (shipped_qty / total_qty * 100) if total_qty > 0 else 0
            
            # Determinar si tiene bloqueos (simulado)
            has_blocks = random.random() < 0.3
            needs_attention = completion < 50 or has_blocks
            
            # Días hasta entrega
            delivery_date_obj = datetime.fromisoformat(order["delivery_date"]).date() if isinstance(order["delivery_date"], str) else order["delivery_date"]
            days_until = (delivery_date_obj - date.today()).days
            
            # Determinar estado
            if completion == 100:
                status_val = "COMPLETED"
                status_label = "Completado"
            elif has_blocks:
                status_val = "BLOCKED"
                status_label = "Con Bloqueos"
            elif completion > 0:
                status_val = "PARTIAL"
                status_label = "Parcial"
            else:
                status_val = "IN_PROCESS"
                status_label = "En Proceso"
            
            # Aplicar filtros
            if status and status_val != status:
                continue
            if priority and order.get("priority", "NORMAL") != priority:
                continue
            if requires_attention is not None and needs_attention != requires_attention:
                continue
            if customer and customer.lower() not in order["customer_name"].lower():
                continue
            
            # Asignar responsable según estado y departamento
            if status_val in ["IN_PROCESS", "PARTIAL"]:
                manager = next((m for m in MANAGERS if m["department"] == "comercial"), MANAGERS[0])
            elif status_val == "BLOCKED":
                manager = next((m for m in MANAGERS if m["department"] == "produccion"), MANAGERS[0])
            elif status_val == "COMPLETED":
                manager = next((m for m in MANAGERS if m["department"] == "logistica"), MANAGERS[1])
            else:
                manager = random.choice(MANAGERS)
            
            orders_summary.append({
                "order_id": order["order_id"],
                "order_number": order["order_id"],
                "customer_name": order["customer_name"],
                "order_date": order["order_date"],
                "delivery_date": order["delivery_date"],
                "status": status_val,
                "status_label": status_label,
                "priority": order.get("priority", "NORMAL"),
                "total_lines": len(order_lines),
                "completion_percentage": round(completion, 2),
                "total_amount": order["total_amount"],
                "has_blocks": has_blocks,
                "requires_attention": needs_attention,
                "days_until_delivery": days_until,
                "responsible_manager": manager["manager_name"],
                "responsible_email": manager["email"],
                "responsible_department": manager["department"]
            })
        
        # Ordenar por atención requerida y fecha
        orders_summary.sort(key=lambda x: (not x["requires_attention"], x["days_until_delivery"]))
        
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


@router.get("/managers")
async def get_managers() -> Dict[str, Any]:
    """
    Lista de gestores disponibles por departamento
    """
    return {
        "success": True,
        "data": {
            "managers": MANAGERS,
            "departments": list(set(m["department"] for m in MANAGERS))
        }
    }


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
    Actualizar estado de línea específica
    """
    logger.info(f"Actualizando línea {line_id} del pedido {order_id} a {new_status}")
    
    return {
        "success": True,
        "message": "Estado de línea actualizado",
        "data": {
            "order_id": order_id,
            "line_id": line_id,
            "new_status": new_status,
            "reason": reason,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
    }


@router.put("/order_tracking/{order_id}/line/{line_id}/manager")
async def assign_line_manager(
    order_id: str,
    line_id: str,
    manager_id: str = Body(..., embed=True)
) -> Dict[str, Any]:
    """
    Asignar gestor a una línea
    """
    manager = next((m for m in MANAGERS if m["manager_id"] == manager_id), None)
    
    if not manager:
        raise HTTPException(status_code=404, detail="Gestor no encontrado")
    
    logger.info(f"Asignando {manager['manager_name']} a línea {line_id}")
    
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


@router.post("/order_tracking/{order_id}/line/{line_id}/unblock")
async def unblock_line(
    order_id: str,
    line_id: str,
    resolution_notes: str = Body(..., embed=True),
    resolved_by: str = Body("Sistema", embed=True)
) -> Dict[str, Any]:
    """
    Desbloquear una línea (resolver issue)
    """
    logger.info(f"Desbloqueando línea {line_id} del pedido {order_id}")
    
    return {
        "success": True,
        "message": "Línea desbloqueada correctamente",
        "data": {
            "order_id": order_id,
            "line_id": line_id,
            "resolution_notes": resolution_notes,
            "resolved_by": resolved_by,
            "resolved_at": datetime.now(timezone.utc).isoformat()
        }
    }



@router.post("/order_tracking/{order_id}/line/{line_id}/split")
async def split_delivery_line(
    order_id: str,
    line_id: str,
    split_quantities: List[int] = Body(..., description="Lista de cantidades para cada nueva línea"),
    reason: Optional[str] = Body(None, description="Razón para dividir la línea"),
    split_by: str = Body("Sistema", embed=True)
) -> Dict[str, Any]:
    """
    Partir una línea de pedido en múltiples líneas con cantidades específicas.
    Útil para entregas parciales o diferentes fechas de entrega.
    
    Ejemplo de split_quantities: [50, 30, 20] dividirá una línea de 100 unidades en 3 líneas
    """
    try:
        logger.info(f"Dividiendo línea {line_id} del pedido {order_id} en {len(split_quantities)} partes")
        
        # En producción, validar que la suma de split_quantities = cantidad original
        total_split = sum(split_quantities)
        
        # Generar nuevas líneas
        new_lines = []
        for i, quantity in enumerate(split_quantities, start=1):
            new_line_id = f"{line_id}-SPLIT{i}"
            new_lines.append({
                "line_id": new_line_id,
                "original_line_id": line_id,
                "quantity": quantity,
                "split_index": i,
                "created_at": datetime.now(timezone.utc).isoformat()
            })
        
        # Guardar en caché temporal (en producción sería BD)
        if order_id not in _split_lines_cache:
            _split_lines_cache[order_id] = []
        _split_lines_cache[order_id].extend(new_lines)
        
        logger.info(f"Líneas partidas guardadas en caché: {len(new_lines)} nuevas líneas para pedido {order_id}")
        
        return {
            "success": True,
            "message": f"Línea dividida en {len(split_quantities)} partes",
            "data": {
                "order_id": order_id,
                "original_line_id": line_id,
                "total_quantity": total_split,
                "new_lines": new_lines,
                "reason": reason,
                "split_by": split_by,
                "split_at": datetime.now(timezone.utc).isoformat()
            }
        }
    except Exception as e:
        logger.error(f"Error dividiendo línea: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al dividir la línea")


@router.post("/order_tracking/{order_id}/merge_lines")
async def merge_delivery_lines(
    order_id: str,
    line_ids: List[str] = Body(..., description="Lista de IDs de líneas a unir"),
    merge_reason: Optional[str] = Body(None, description="Razón para unir las líneas"),
    merged_by: str = Body("Sistema", embed=True)
) -> Dict[str, Any]:
    """
    Unir múltiples líneas de pedido en una sola línea consolidada.
    Las líneas deben ser del mismo artículo para poder unirse.
    
    Ejemplo: Unir líneas SPLIT para consolidar entregas
    """
    try:
        logger.info(f"Uniendo {len(line_ids)} líneas del pedido {order_id}")
        
        if len(line_ids) < 2:
            raise HTTPException(status_code=400, detail="Se necesitan al menos 2 líneas para unir")
        
        # En producción, validar que todas las líneas sean del mismo artículo
        # y calcular cantidad total
        
        new_line_id = f"{line_ids[0]}-MERGED"
        
        return {
            "success": True,
            "message": f"{len(line_ids)} líneas unidas correctamente",
            "data": {
                "order_id": order_id,
                "original_line_ids": line_ids,
                "new_line_id": new_line_id,
                "merged_by": merged_by,
                "merge_reason": merge_reason,
                "merged_at": datetime.now(timezone.utc).isoformat()
            }
        }
    except Exception as e:
        logger.error(f"Error uniendo líneas: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/order_tracking/{order_id}/split_lines")
async def get_split_lines(order_id: str) -> Dict[str, Any]:
    """
    Obtener las líneas partidas de un pedido específico
    """
    try:
        split_lines = _split_lines_cache.get(order_id, [])
        return {
            "success": True,
            "data": {
                "order_id": order_id,
                "split_lines": split_lines,
                "total_split_lines": len(split_lines)
            }
        }
    except Exception as e:
        logger.error(f"Error obteniendo líneas partidas: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener líneas partidas")


@router.post("/orders/upload_csv")
async def upload_orders_csv(file: UploadFile = File(...)) -> Dict[str, Any]:
    """
    Cargar pedidos de venta desde CSV.
    Columnas: CodOrder, IDCustomer, IDArticle, Quantity, OrderDate, DeliveryDate
    """
    try:
        if not file.filename.endswith('.csv'):
            raise HTTPException(status_code=400, detail="El archivo debe ser un CSV")
        
        contents = await file.read()
        
        # Intentar múltiples codificaciones comunes
        decoded = None
        for encoding in ['utf-8', 'latin-1', 'iso-8859-1', 'cp1252', 'utf-8-sig']:
            try:
                decoded = contents.decode(encoding)
                logger.info(f"CSV decodificado exitosamente con {encoding}")
                break
            except UnicodeDecodeError:
                continue
        
        if decoded is None:
            raise HTTPException(status_code=400, detail="No se pudo decodificar el archivo CSV. Intenta guardarlo como UTF-8")
        
        # Detectar delimitador automáticamente (coma o punto y coma)
        sniffer = csv.Sniffer()
        sample = decoded[:1024]
        try:
            delimiter = sniffer.sniff(sample).delimiter
            logger.info(f"Delimitador detectado: '{delimiter}'")
        except:
            delimiter = ','
        
        csv_reader = csv.DictReader(io.StringIO(decoded), delimiter=delimiter)
        
        required_columns = {'CodOrder', 'IDCustomer', 'IDArticle', 'Quantity', 'OrderDate', 'DeliveryDate'}
        if not required_columns.issubset(set(csv_reader.fieldnames or [])):
            raise HTTPException(
                status_code=400,
                detail=f"El CSV debe contener las columnas: {', '.join(required_columns)}"
            )
        
        orders_created = 0
        errors = []
        
        for idx, row in enumerate(csv_reader, start=2):
            try:
                # Validar y crear pedido (mock - en producción iría a BD)
                order_id = f"ORD{uuid.uuid4().hex[:8].upper()}"
                
                # Validar datos - manejar formato español
                quantity_str = row['Quantity'].replace('.', '').replace(',', '.')
                quantity = float(quantity_str)
                order_date = datetime.strptime(row['OrderDate'], '%Y-%m-%d').date()
                delivery_date = datetime.strptime(row['DeliveryDate'], '%Y-%m-%d').date()
                
                # En producción aquí se insertaría en la base de datos
                logger.info(f"Pedido creado: {order_id} - {row['CodOrder']}")
                orders_created += 1
                
            except ValueError as e:
                errors.append(f"Línea {idx}: Error de formato - {str(e)}")
            except Exception as e:
                errors.append(f"Línea {idx}: {str(e)}")
        
        return {
            "success": True,
            "message": f"{orders_created} pedidos procesados correctamente",
            "data": {
                "orders_created": orders_created,
                "errors": errors,
                "total_rows": orders_created + len(errors)
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error cargando CSV de pedidos: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error al procesar CSV: {str(e)}")

