"""Endpoints para Gantt Chart Planner con checkpoints de material y fabricación"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
from datetime import datetime, timedelta
import logging

from ..database import get_database

logger = logging.getLogger(__name__)
router = APIRouter()


async def calculate_material_checkpoint(order_data: Dict, db) -> Dict:
    """
    Calcular checkpoint 'OK Material para Fabricar'
    Verifica:
    1. Si hay stock suficiente → Verde (listo para fabricar)
    2. Si hay compras pendientes que completan stock → Azul (llegará material)
    """
    article_id = order_data.get("IDArticle") or order_data.get("idArticle")
    quantity_needed = float(order_data.get("Quantity") or order_data.get("quantity") or 0)
    
    # Obtener stock actual
    stock_items = await db.stock.find({"IDArticle": article_id}).to_list(length=None)
    current_stock = sum(float(item.get("Quantity", 0)) for item in stock_items)
    
    # Obtener compras pendientes
    purchase_items = await db.purchase_orders.find({
        "IDArticle": article_id
    }).to_list(length=None)
    
    pending_purchases = 0
    earliest_delivery = None
    
    for purchase in purchase_items:
        qty = float(purchase.get("Quantity", 0))
        received = float(purchase.get("quantityReceived", 0))
        pending = qty - received
        
        if pending > 0:
            pending_purchases += pending
            delivery_date = purchase.get("deliveryDate") or purchase.get("DeliveryDate")
            if delivery_date:
                try:
                    if isinstance(delivery_date, str):
                        delivery = datetime.fromisoformat(delivery_date.replace('Z', ''))
                    else:
                        delivery = delivery_date
                    
                    if earliest_delivery is None or delivery < earliest_delivery:
                        earliest_delivery = delivery
                except:
                    pass
    
    # Determinar estado
    if current_stock >= quantity_needed:
        # HAY STOCK → Verde, listo para fabricar
        start_date = order_data.get("PlannedStartDate") or order_data.get("startDate")
        if start_date:
            try:
                if isinstance(start_date, str):
                    checkpoint_date = datetime.fromisoformat(start_date.replace('Z', ''))
                else:
                    checkpoint_date = start_date
            except:
                checkpoint_date = datetime.now()
        else:
            checkpoint_date = datetime.now()
        
        return {
            "checkpoint": "READY_TO_MANUFACTURE",
            "date": checkpoint_date.strftime("%Y-%m-%d"),
            "icon": "wrench",  # 🔧 llave
            "color": "green",
            "is_ready": True,
            "description": f"Listo para fabricar - Stock: {current_stock:.0f}/{quantity_needed:.0f}"
        }
    
    elif pending_purchases > 0 and (current_stock + pending_purchases) >= quantity_needed:
        # HAY COMPRAS PENDIENTES que completan → Azul, llegará material
        checkpoint_date = earliest_delivery or datetime.now() + timedelta(days=7)
        
        return {
            "checkpoint": "MATERIAL_INCOMING",
            "date": checkpoint_date.strftime("%Y-%m-%d"),
            "icon": "shopping-cart",  # 🛒 carrito
            "color": "blue",
            "is_ready": False,
            "description": f"Material en compra - Falta: {(quantity_needed - current_stock):.0f}, Llega: {pending_purchases:.0f}"
        }
    
    else:
        # NO HAY SUFICIENTE → Rojo, falta material
        return {
            "checkpoint": "MATERIAL_MISSING",
            "date": datetime.now().strftime("%Y-%m-%d"),
            "icon": "alert-circle",
            "color": "red",
            "is_ready": False,
            "description": f"Falta material - Stock: {current_stock:.0f}/{quantity_needed:.0f}"
        }


def calculate_fabrication_checkpoint(order_data: Dict) -> Dict:
    """
    Calcular checkpoint de fabricación programada
    Siempre verde con check - indica fecha prevista de fabricación
    """
    start_date = order_data.get("PlannedStartDate") or order_data.get("startDate")
    end_date = order_data.get("PlannedEndDate") or order_data.get("endDate")
    
    if start_date:
        try:
            if isinstance(start_date, str):
                fab_date = datetime.fromisoformat(start_date.replace('Z', ''))
            else:
                fab_date = start_date
        except:
            fab_date = datetime.now()
    else:
        fab_date = datetime.now()
    
    return {
        "checkpoint": "SCHEDULED_FABRICATION",
        "date": fab_date.strftime("%Y-%m-%d"),
        "icon": "check-circle",  # ✓ check
        "color": "green",
        "is_ready": True,
        "description": f"Fabricación programada"
    }


@router.get("/gantt_planner")
async def get_gantt_planner_data() -> Dict[str, Any]:
    """
    Endpoint para obtener datos del Gantt Chart con checkpoints
    Incluye órdenes de fabricación con sus barras temporales y milestones
    """
    try:
        # Obtener órdenes de fabricación
        articles = get_articles()
        orders = generate_mock_manufacturing_orders(25, articles)
        
        # Filtrar solo órdenes activas (LAUNCHED, PAUSED, IN_PROGRESS)
        active_orders = [
            o for o in orders 
            if o["IDMOSituation"] in ["LAUNCHED", "PAUSED", "IN_PROGRESS", "PLANNED"]
        ]
        
        # Construir tareas para el Gantt
        gantt_tasks = []
        for order in active_orders:
            # Fechas - usar PlannedStartDate y PlannedEndDate del modelo
            start_date_str = order.get("PlannedStartDate", "")
            end_date_str = order.get("PlannedEndDate", "")
            
            if not start_date_str or not end_date_str:
                continue  # Saltar si no tiene fechas
            
            start_date = datetime.fromisoformat(start_date_str.replace('Z', '+00:00'))
            end_date = datetime.fromisoformat(end_date_str.replace('Z', '+00:00'))
            
            # Calcular checkpoints
            material_checkpoint = calculate_material_checkpoint(order)
            fab_checkpoint = calculate_fabrication_checkpoint(order)
            
            # Calcular progreso real basado en estado
            if order["IDMOSituation"] == "COMPLETED":
                progress = 100
            elif order["IDMOSituation"] == "IN_PROGRESS":
                progress = random.randint(30, 80)
            elif order["IDMOSituation"] == "LAUNCHED":
                progress = random.randint(10, 40)
            elif order["IDMOSituation"] == "PAUSED":
                progress = random.randint(20, 60)
            else:
                progress = 0
            
            gantt_task = {
                "id": order["IDManufacturingOrder"],
                "name": order["CodManufacturingOrder"],
                "description": order["Description"],
                "start": start_date.strftime("%Y-%m-%d"),
                "end": end_date.strftime("%Y-%m-%d"),
                "progress": progress,
                "status": order["IDMOSituation"],
                "priority": order.get("Priority", "NORMAL"),
                "article_code": order.get("IDArticle", "N/A"),
                "quantity_pending": order.get("Quantity", 0),
                "checkpoints": [
                    material_checkpoint,
                    fab_checkpoint
                ],
                "dependencies": [],  # Para futuras implementaciones
                "type": "task"  # Tipo de tarea en Gantt
            }
            
            gantt_tasks.append(gantt_task)
        
        # Ordenar por fecha de inicio
        gantt_tasks.sort(key=lambda x: x["start"])
        
        # Calcular estadísticas
        total_tasks = len(gantt_tasks)
        tasks_with_material = sum(1 for t in gantt_tasks if t["checkpoints"][0]["is_ready"])
        tasks_ready_to_fab = sum(1 for t in gantt_tasks if t["checkpoints"][1]["is_ready"])
        
        return {
            "success": True,
            "data": {
                "tasks": gantt_tasks,
                "total": total_tasks,
                "statistics": {
                    "total_tasks": total_tasks,
                    "material_ready": tasks_with_material,
                    "fabrication_ready": tasks_ready_to_fab,
                    "in_progress": len([t for t in gantt_tasks if t["status"] == "IN_PROGRESS"]),
                    "completed": len([t for t in gantt_tasks if t["status"] == "COMPLETED"])
                },
                "view_settings": {
                    "scale": "day",
                    "start_date": min(t["start"] for t in gantt_tasks) if gantt_tasks else None,
                    "end_date": max(t["end"] for t in gantt_tasks) if gantt_tasks else None
                }
            }
        }
    except Exception as e:
        logger.error(f"Error fetching Gantt planner data: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener datos del planificador")


@router.get("/gantt_planner/checkpoints/{order_id}")
async def get_order_checkpoints(order_id: str) -> Dict[str, Any]:
    """
    Obtener detalles de checkpoints para una orden específica
    """
    try:
        # En producción, buscaría en base de datos real
        # Por ahora, generamos datos de ejemplo
        articles = get_articles()
        orders = generate_mock_manufacturing_orders(25, articles)
        
        order = next((o for o in orders if o["IDManufacturingOrder"] == order_id), None)
        
        if not order:
            raise HTTPException(status_code=404, detail="Orden no encontrada")
        
        material_checkpoint = calculate_material_checkpoint(order)
        fab_checkpoint = calculate_fabrication_checkpoint(order)
        
        return {
            "success": True,
            "data": {
                "order_id": order_id,
                "order_code": order["CodManufacturingOrder"],
                "checkpoints": [material_checkpoint, fab_checkpoint],
                "timeline": {
                    "material_date": material_checkpoint["date"],
                    "start_date": order.get("PlannedStartDate", ""),
                    "end_date": order.get("PlannedEndDate", "")
                }
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching checkpoints: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener checkpoints")
