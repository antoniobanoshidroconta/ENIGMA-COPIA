"""Gantt Chart Data Endpoints"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any, List, Optional
import logging
from datetime import date, timedelta
from .kpis import get_mock_data

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/gantt_data")
async def get_gantt_data(
    view_type: str = Query("manufacturing", description="Tipo de vista: manufacturing, sales, purchases")
) -> Dict[str, Any]:
    """
    Obtener datos para diagrama de Gantt
    """
    try:
        data = get_mock_data()

        if view_type == "manufacturing":
            orders = data["manufacturing_orders"]
            gantt_tasks = []

            for order in orders:
                gantt_tasks.append({
                    "id": order["fab_order_id"],
                    "name": f"{order['article_code']} - {order['description'][:30]}",
                    "start": order["start_date"],
                    "end": order["end_date"],
                    "progress": order["progress"],
                    "status": order["status"],
                    "quantity": order["quantity"],
                    "type": "manufacturing"
                })

        elif view_type == "sales":
            orders = data["sales_headers"]
            gantt_tasks = []

            for order in orders:
                if order["status"] not in ["CANCELLED"]:
                    gantt_tasks.append({
                        "id": order["order_id"],
                        "name": f"{order['customer_name']} - {order['order_id']}",
                        "start": order["order_date"],
                        "end": order["delivery_date"],
                        "progress": 100 if order["status"] == "DELIVERED" else 50 if order["status"] == "SHIPPED" else 25,
                        "status": order["status"],
                        "priority": order["priority"],
                        "type": "sales"
                    })

        elif view_type == "purchases":
            orders = data["purchase_headers"]
            gantt_tasks = []

            for order in orders:
                if order["status"] not in ["CANCELLED"]:
                    gantt_tasks.append({
                        "id": order["order_id"],
                        "name": f"{order['supplier_name']} - {order['order_id']}",
                        "start": order["order_date"],
                        "end": order["expected_date"],
                        "progress": 100 if order["status"] == "RECEIVED" else 50 if order["status"] == "CONFIRMED" else 10,
                        "status": order["status"],
                        "type": "purchase"
                    })

        else:
            raise HTTPException(status_code=400, detail="Tipo de vista no válido")

        return {
            "success": True,
            "data": {
                "tasks": gantt_tasks,
                "view_type": view_type,
                "total_tasks": len(gantt_tasks)
            }
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generando datos de Gantt: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/update_of_schedule")
async def update_schedule(
    task_id: str,
    new_start: Optional[str] = None,
    new_end: Optional[str] = None,
    new_progress: Optional[float] = None
) -> Dict[str, Any]:
    """
    Actualizar calendario de tareas (simulado)
    """
    try:
        # En producción, esto actualizaría la base de datos
        logger.info(f"Actualizando tarea {task_id}: start={new_start}, end={new_end}, progress={new_progress}")

        return {
            "success": True,
            "message": "Calendario actualizado correctamente",
            "data": {
                "task_id": task_id,
                "new_start": new_start,
                "new_end": new_end,
                "new_progress": new_progress,
                "updated_at": date.today().isoformat()
            }
        }

    except Exception as e:
        logger.error(f"Error actualizando calendario: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))