"""Endpoints para Gantt Chart Planner con checkpoints de material y fabricación"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
from datetime import datetime, timedelta
import logging
import random

from ..utils.mock_data_comprehensive import (
    generate_mock_manufacturing_orders,
    generate_mock_articles
)

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache
_gantt_cache = None
_articles_cache = None


def get_articles():
    global _articles_cache
    if _articles_cache is None:
        _articles_cache = generate_mock_articles(50)
    return _articles_cache


def calculate_material_checkpoint(order_data: Dict) -> Dict:
    """
    Calcular checkpoint 'OK Material para Fabricar'
    Basado en llegadas de compras estimadas
    """
    # Usar PlannedStartDate del modelo real
    start_date_str = order_data.get("PlannedStartDate", order_data.get("RequiredStartDate"))
    if not start_date_str:
        start_date = datetime.now()
    else:
        # Si es ISO format con tiempo, extraer solo la fecha
        start_date = datetime.fromisoformat(start_date_str.replace('Z', '+00:00'))
    
    # Simular que el material llega 5-15 días antes de la fecha de inicio requerida
    days_before = random.randint(5, 15)
    material_ok_date = start_date - timedelta(days=days_before)
    
    # Estado: si ya pasó la fecha, material OK
    is_ready = material_ok_date <= datetime.now()
    
    return {
        "checkpoint": "OK_MATERIAL",
        "date": material_ok_date.strftime("%Y-%m-%d"),
        "is_ready": is_ready,
        "description": "Material disponible para fabricar"
    }


def calculate_fabrication_checkpoint(order_data: Dict) -> Dict:
    """
    Calcular checkpoint 'OK para Fabricar'
    Basado en capacidad y tiempos de fabricación
    """
    # Usar PlannedStartDate del modelo real
    start_date_str = order_data.get("PlannedStartDate", order_data.get("RequiredStartDate"))
    if not start_date_str:
        fab_ok_date = datetime.now()
    else:
        fab_ok_date = datetime.fromisoformat(start_date_str.replace('Z', '+00:00'))
    
    # Estado: si estamos cerca de la fecha o ya pasó
    is_ready = (fab_ok_date - datetime.now()).days <= 7
    
    return {
        "checkpoint": "OK_FABRICAR",
        "date": fab_ok_date.strftime("%Y-%m-%d"),
        "is_ready": is_ready,
        "description": "Listo para iniciar fabricación"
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
