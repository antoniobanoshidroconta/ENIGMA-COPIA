"""Order Tracking mejorado con datos completos de cliente y comercial"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any
import logging
from datetime import date, datetime, timezone, timedelta
import random
from ..endpoints.order_tracking import calculate_line_status, MANAGERS, STATUS_LABELS
from ..models.order_tracking import LineStatus
from ..utils.enhanced_mock_data import get_enhanced_data

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/enhanced/order_tracking/{order_id}")
async def get_enhanced_order_tracking(order_id: str) -> Dict[str, Any]:
    """
    Tracking mejorado con datos completos de cliente y comercial
    """
    try:
        data = get_enhanced_data()
        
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
        
        # Procesar líneas con estado detallado
        lines_tracking = []
        line_number = 1
        
        for line in order_lines:
            status_info = calculate_line_status(line, data["stocks"], data["articles"])
            
            config_pending = []
            if status_info["status"] == LineStatus.PENDING_CONFIG:
                config_pending = ["Especificaciones técnicas", "Diámetro exacto", "Material", "Certificaciones"]
            
            line_track = {
                "line_id": line["line_id"],
                "order_id": order_id,
                "line_number": line_number,
                "article_id": line["article_id"],
                "article_code": line["article_code"],
                "description": line["description"],
                "family": line["family"],
                "subcategory": line["subcategory"],
                "quantity_ordered": line["quantity"],
                "quantity_produced": line["quantity"] if status_info["production_progress"] == 100 else line["quantity"] * status_info["production_progress"] / 100,
                "quantity_shipped": line.get("shipped_qty", 0),
                "quantity_pending": status_info["quantity_pending"],
                "unit_price": line["unit_price"],
                "line_total": line["line_total"],
                "status": status_info["status"],
                "status_label": status_info["status_label"],
                "assigned_manager": status_info["assigned_manager"],
                "manager_name": status_info["manager_name"],
                "manager_department": status_info["manager_department"],
                "is_blocked": status_info["is_blocked"],
                "block_reason": status_info["block_reason"],
                "block_type": status_info["block_type"],
                "available_stock": status_info["available_stock"],
                "stock_location": "ALM-CENTRAL" if status_info["available_stock"] > 0 else None,
                "production_order_id": status_info["production_order_id"],
                "production_progress": status_info["production_progress"],
                "expected_ship_date": (date.today() + timedelta(days=random.randint(1, 15))).isoformat(),
                "last_update": datetime.now(timezone.utc).isoformat(),
                "requires_config": status_info["status"] == LineStatus.PENDING_CONFIG,
                "config_pending_items": config_pending
            }
            
            lines_tracking.append(line_track)
            line_number += 1
        
        # Métricas
        total_lines = len(lines_tracking)
        completed_lines = sum(1 for l in lines_tracking if l["status"] == LineStatus.COMPLETED)
        blocked_lines = sum(1 for l in lines_tracking if l["is_blocked"])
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
        for line in lines_tracking:
            if line["is_blocked"]:
                alerts.append({
                    "type": "error",
                    "line_number": line["line_number"],
                    "article_code": line["article_code"],
                    "message": line["block_reason"],
                    "block_type": line["block_type"]
                })
        
        # Historial simulado
        history = [
            {
                "history_id": "HIST000001",
                "order_id": order_id,
                "event_type": "status_change",
                "previous_value": "NONE",
                "new_value": "PENDING",
                "changed_by": order["comercial_name"],
                "change_date": (datetime.now(timezone.utc) - timedelta(days=random.randint(10, 30))).isoformat(),
                "reason": "Creación de pedido",
                "notes": f"Pedido tipo {order['order_type']} creado"
            }
        ]
        
        tracking_detail = {
            "order_id": order["order_id"],
            "order_type": order["order_type"],
            "customer": {
                "client_id": order["customer_id"],
                "client_code": order["customer_code"],
                "client_name": order["customer_name"],
                "client_type": order["customer_type"],
                "contact_person": order["customer_contact"],
                "email": order["customer_email"],
                "phone": order["customer_phone"],
                "address": order["customer_address"],
                "city": order["customer_city"],
                "payment_terms": order["payment_terms"]
            },
            "comercial": {
                "comercial_id": order["comercial_id"],
                "full_name": order["comercial_name"],
                "email": order["comercial_email"],
                "phone": order["comercial_phone"],
                "area": order["comercial_area"]
            },
            "order_date": order["order_date"],
            "delivery_date": order["delivery_date"],
            "priority": order["priority"],
            "total_amount": order["total_amount"],
            "overall_status": overall_status,
            "overall_status_label": overall_status_label,
            "completion_percentage": round(completion_percentage, 2),
            "total_lines": total_lines,
            "completed_lines": completed_lines,
            "blocked_lines": blocked_lines,
            "lines": lines_tracking,
            "shipments": [],
            "history": history,
            "alerts": alerts,
            "requires_attention": len(alerts) > 0,
            "notes": order.get("notes"),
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
        logger.error(f"Error en enhanced tracking: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/enhanced/orders_list")
async def get_enhanced_orders_list() -> Dict[str, Any]:
    """
    Lista mejorada de pedidos con tipo y comercial
    """
    try:
        data = get_enhanced_data()
        orders_summary = []
        
        for order in data["sales_headers"]:
            order_lines = [l for l in data["sales_lines"] if l["order_id"] == order["order_id"]]
            
            if not order_lines:
                continue
            
            total_qty = sum(l["quantity"] for l in order_lines)
            shipped_qty = sum(l.get("shipped_qty", 0) for l in order_lines)
            completion = (shipped_qty / total_qty * 100) if total_qty > 0 else 0
            
            has_blocks = random.random() < 0.3
            
            delivery_date_obj = datetime.fromisoformat(order["delivery_date"]).date() if isinstance(order["delivery_date"], str) else order["delivery_date"]
            days_until = (delivery_date_obj - date.today()).days
            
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
            
            orders_summary.append({
                "order_id": order["order_id"],
                "order_type": order["order_type"],
                "customer_name": order["customer_name"],
                "customer_code": order["customer_code"],
                "customer_type": order["customer_type"],
                "comercial_name": order["comercial_name"],
                "comercial_area": order["comercial_area"],
                "order_date": order["order_date"],
                "delivery_date": order["delivery_date"],
                "status": status_val,
                "status_label": status_label,
                "priority": order.get("priority", "NORMAL"),
                "total_lines": len(order_lines),
                "completion_percentage": round(completion, 2),
                "total_amount": order["total_amount"],
                "has_blocks": has_blocks,
                "requires_attention": completion < 50 or has_blocks,
                "days_until_delivery": days_until
            })
        
        orders_summary.sort(key=lambda x: (not x["requires_attention"], x["days_until_delivery"]))
        
        return {
            "success": True,
            "data": {
                "total_orders": len(orders_summary),
                "orders": orders_summary
            }
        }
        
    except Exception as e:
        logger.error(f"Error en lista mejorada: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))