"""
Endpoints para Gantt Chart Planner con disponibilidad de materiales
Calcula estados basados en:
- Stock actual
- Compras pendientes  
- Ventas pendientes
- Órdenes de fabricación (consumo)
"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
from datetime import datetime, timedelta
import logging
from collections import defaultdict

from ..database import get_database

logger = logging.getLogger(__name__)
router = APIRouter()


async def calculate_material_availability(order_data: Dict, db) -> Dict[str, Any]:
    """
    Calcula disponibilidad de materiales para una orden de fabricación
    Fórmula: Disponible = Stock + Compras - Ventas - Otras Fabricaciones
    
    Returns:
        Dict con status, color, icon, is_ready, details
    """
    article_id = order_data.get("IDArticle") or order_data.get("idArticle")
    quantity_needed = float(order_data.get("Quantity") or order_data.get("quantity") or 0)
    order_id = order_data.get("idMO") or order_data.get("IDManufacturingOrder")
    order_start_date = order_data.get("PlannedStartDate") or order_data.get("startDate")
    
    # Parse start date
    if order_start_date:
        try:
            if isinstance(order_start_date, str):
                start_date_obj = datetime.fromisoformat(order_start_date.replace('Z', ''))
            else:
                start_date_obj = order_start_date
        except:
            start_date_obj = datetime.now()
    else:
        start_date_obj = datetime.now()
    
    # 1. STOCK ACTUAL (+)
    stock_items = await db.stock.find({"IDArticle": article_id}).to_list(length=None)
    current_stock = sum(float(item.get("Quantity", 0) or item.get("quantity", 0)) for item in stock_items)
    
    # 2. COMPRAS PENDIENTES (+)
    purchase_items = await db.purchase_orders.find({"IDArticle": article_id}).to_list(length=None)
    
    pending_purchases = 0
    earliest_delivery = None
    
    for purchase in purchase_items:
        qty = float(purchase.get("Quantity", 0) or purchase.get("quantity", 0))
        received = float(purchase.get("QuantityReceived", 0) or purchase.get("quantityReceived", 0))
        pending = qty - received
        
        if pending > 0:
            delivery_date = purchase.get("DeliveryDate") or purchase.get("deliveryDate")
            
            # Solo contar si llega antes de la fecha de inicio de fabricación
            if delivery_date:
                try:
                    if isinstance(delivery_date, str):
                        delivery_dt = datetime.fromisoformat(delivery_date.replace('Z', ''))
                    else:
                        delivery_dt = delivery_date
                    
                    if delivery_dt <= start_date_obj:
                        pending_purchases += pending
                        
                    if earliest_delivery is None or delivery_dt < earliest_delivery:
                        earliest_delivery = delivery_dt
                except:
                    pass
    
    # 3. VENTAS PENDIENTES (-)
    sales_items = await db.sales_orders.find({"IDArticle": article_id}).to_list(length=None)
    
    pending_sales = 0
    for sale in sales_items:
        qty = float(sale.get("Quantity", 0) or sale.get("quantity", 0))
        delivered = float(sale.get("deliveredQuantity", 0) or sale.get("QuantityDelivered", 0))
        pending = qty - delivered
        
        if pending > 0:
            pending_sales += pending
    
    # 4. OTRAS ÓRDENES DE FABRICACIÓN (-)
    other_mo_items = await db.manufacturing_orders.find({
        "IDArticle": article_id,
        "idMO": {"$ne": order_id}
    }).to_list(length=None)
    
    other_mo_consumption = 0
    for mo in other_mo_items:
        # Solo contar órdenes activas
        status = mo.get("Status") or mo.get("status") or ""
        if status in ["LAUNCHED", "IN_PROGRESS", "PLANNED"]:
            qty = float(mo.get("Quantity", 0) or mo.get("quantity", 0))
            produced = float(mo.get("ProducedQuantity", 0) or 0)
            pending = qty - produced
            other_mo_consumption += pending
    
    # CÁLCULO FINAL
    available = current_stock + pending_purchases - pending_sales - other_mo_consumption
    
    # DETERMINAR ESTADO
    if available >= quantity_needed:
        # ✅ LISTO PARA FABRICAR - Verde + Wrench (🔧)
        return {
            "status": "READY_TO_MANUFACTURE",
            "color": "green",
            "icon": "wrench",
            "is_ready": True,
            "message": f"Listo para fabricar",
            "details": {
                "needed": quantity_needed,
                "available": available,
                "stock": current_stock,
                "purchases": pending_purchases,
                "sales": pending_sales,
                "other_mo": other_mo_consumption,
                "surplus": available - quantity_needed
            }
        }
    elif (current_stock + pending_purchases) >= quantity_needed and earliest_delivery:
        # 📦 MATERIAL EN CAMINO - Azul + Shopping Cart (🛒)
        return {
            "status": "MATERIAL_INCOMING",
            "color": "blue",
            "icon": "shopping-cart",
            "is_ready": False,
            "message": f"Material en compra (llega {earliest_delivery.strftime('%d/%m/%Y')})",
            "details": {
                "needed": quantity_needed,
                "available": available,
                "stock": current_stock,
                "purchases": pending_purchases,
                "sales": pending_sales,
                "other_mo": other_mo_consumption,
                "deficit": quantity_needed - available,
                "expected_delivery": earliest_delivery.strftime('%Y-%m-%d')
            }
        }
    else:
        # ❌ FALTA MATERIAL - Rojo + Alert (⚠️)
        return {
            "status": "MATERIAL_MISSING",
            "color": "red",
            "icon": "alert-triangle",
            "is_ready": False,
            "message": f"Falta material ({quantity_needed - available:.1f} unidades)",
            "details": {
                "needed": quantity_needed,
                "available": available,
                "stock": current_stock,
                "purchases": pending_purchases,
                "sales": pending_sales,
                "other_mo": other_mo_consumption,
                "deficit": quantity_needed - available
            }
        }


@router.get("/gantt_planner")
async def get_gantt_planner_data() -> Dict[str, Any]:
    """
    Obtener datos del Gantt Chart con disponibilidad de materiales
    """
    try:
        db = get_database()
        
        # Obtener órdenes de fabricación activas
        mo_cursor = db.manufacturing_orders.find({
            "Status": {"$in": ["LAUNCHED", "IN_PROGRESS", "PLANNED", "PAUSED"]}
        })
        orders = await mo_cursor.to_list(length=None)
        
        gantt_tasks = []
        
        for order in orders:
            # Calcular disponibilidad de materiales
            material_status = await calculate_material_availability(order, db)
            
            # Fechas
            start_date_str = order.get("PlannedStartDate") or order.get("startDate")
            end_date_str = order.get("PlannedEndDate") or order.get("endDate")
            
            if not start_date_str or not end_date_str:
                continue
            
            try:
                if isinstance(start_date_str, str):
                    start_date = datetime.fromisoformat(start_date_str.replace('Z', ''))
                else:
                    start_date = start_date_str
                
                if isinstance(end_date_str, str):
                    end_date = datetime.fromisoformat(end_date_str.replace('Z', ''))
                else:
                    end_date = end_date_str
            except:
                continue
            
            # Calcular progreso
            quantity = float(order.get("Quantity", 0) or 0)
            produced = float(order.get("ProducedQuantity", 0) or 0)
            progress = int((produced / quantity * 100) if quantity > 0 else 0)
            
            gantt_task = {
                "id": str(order.get("idMO") or order.get("_id")),
                "name": order.get("CodManufacturingOrder") or str(order.get("idMO")),
                "description": order.get("description") or f"Fabricación {order.get('IDArticle')}",
                "article_code": order.get("IDArticle") or order.get("idArticle"),
                "start": start_date.strftime("%Y-%m-%d"),
                "end": end_date.strftime("%Y-%m-%d"),
                "progress": progress,
                "quantity": quantity,
                "produced": produced,
                "pending": quantity - produced,
                "status": order.get("Status") or order.get("status") or "PLANNED",
                "priority": order.get("Priority") or order.get("priority") or 5,
                "material_status": material_status["status"],
                "color": material_status["color"],
                "icon": material_status["icon"],
                "is_ready": material_status["is_ready"],
                "material_message": material_status["message"],
                "material_details": material_status["details"]
            }
            
            gantt_tasks.append(gantt_task)
        
        # Ordenar por fecha de inicio
        gantt_tasks.sort(key=lambda x: x["start"])
        
        # Estadísticas
        total = len(gantt_tasks)
        ready = sum(1 for t in gantt_tasks if t["is_ready"])
        incoming = sum(1 for t in gantt_tasks if t["material_status"] == "MATERIAL_INCOMING")
        missing = sum(1 for t in gantt_tasks if t["material_status"] == "MATERIAL_MISSING")
        
        return {
            "success": True,
            "data": {
                "tasks": gantt_tasks,
                "total": total,
                "statistics": {
                    "total_tasks": total,
                    "material_ready": ready,
                    "material_incoming": incoming,
                    "material_missing": missing,
                    "in_progress": len([t for t in gantt_tasks if t["status"] == "IN_PROGRESS"]),
                }
            }
        }
        
    except Exception as e:
        logger.error(f"Error in gantt_planner: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error al calcular Gantt: {str(e)}")


@router.get("/gantt_planner/{order_id}")
async def get_order_material_status(order_id: str) -> Dict[str, Any]:
    """
    Obtener estado de materiales para una orden específica
    """
    try:
        db = get_database()
        
        # Buscar orden
        order = await db.manufacturing_orders.find_one({"idMO": order_id})
        
        if not order:
            raise HTTPException(status_code=404, detail="Orden no encontrada")
        
        # Calcular disponibilidad
        material_status = await calculate_material_availability(order, db)
        
        return {
            "success": True,
            "data": {
                "order_id": order_id,
                "order_code": order.get("CodManufacturingOrder"),
                "article": order.get("IDArticle"),
                "material_status": material_status
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting material status: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
