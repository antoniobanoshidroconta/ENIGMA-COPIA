"""Endpoints para Órdenes de Fabricación (OF)"""

from fastapi import APIRouter, HTTPException, Query, UploadFile, File
from typing import Dict, Any, List, Optional
import logging
import csv
import io
from datetime import datetime, timezone
import uuid

from ..utils.mock_data_comprehensive import (
    generate_mock_manufacturing_orders,
    generate_mock_articles,
    generate_mock_mo_tasks,
    generate_mock_mo_materials
)

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache de datos para consistencia
_articles_cache = None
_orders_cache = None


def get_articles_cache():
    global _articles_cache
    if _articles_cache is None:
        _articles_cache = generate_mock_articles(50)
    return _articles_cache


def get_orders_cache():
    global _orders_cache
    if _orders_cache is None:
        _orders_cache = generate_mock_manufacturing_orders(30, get_articles_cache())
    return _orders_cache


@router.get("/manufacturing_orders")
async def get_manufacturing_orders(
    status: Optional[str] = Query(None, description="Filtrar por estado. Use 'active' para LAUNCHED y PAUSED"),
    search: Optional[str] = Query(None, description="Buscar por código o descripción")
) -> Dict[str, Any]:
    """
    Obtener todas las órdenes de fabricación con filtros opcionales
    """
    try:
        orders = get_orders_cache()
        
        # Aplicar filtros
        filtered_orders = orders
        if status:
            if status == "active":
                # Solo mostrar órdenes activas: Lanzadas y Parcialmente Completadas (Pausadas)
                filtered_orders = [o for o in filtered_orders if o["IDMOSituation"] in ["LAUNCHED", "PAUSED"]]
            else:
                filtered_orders = [o for o in filtered_orders if o["IDMOSituation"] == status]
        if search:
            search_lower = search.lower()
            filtered_orders = [
                o for o in filtered_orders 
                if search_lower in o["CodManufacturingOrder"].lower() 
                or search_lower in o["Description"].lower()
            ]
        
        # Calcular métricas
        total = len(filtered_orders)
        by_status = {}
        for situation in ["CREATED", "PLANNED", "LAUNCHED", "IN_PROGRESS", "PAUSED", "COMPLETED", "CLOSED", "CANCELLED"]:
            by_status[situation] = len([o for o in filtered_orders if o["IDMOSituation"] == situation])
        
        return {
            "success": True,
            "data": {
                "orders": filtered_orders,
                "total": total,
                "metrics": {
                    "total": total,
                    "by_status": by_status
                }
            }
        }
    except Exception as e:
        logger.error(f"Error fetching manufacturing orders: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener órdenes de fabricación")


@router.get("/manufacturing_orders/{order_id}")
async def get_manufacturing_order_detail(order_id: str) -> Dict[str, Any]:
    """
    Obtener detalle completo de una orden de fabricación específica
    """
    try:
        orders = get_orders_cache()
        order = next((o for o in orders if o["IDManufacturingOrder"] == order_id), None)
        
        if not order:
            raise HTTPException(status_code=404, detail="Orden de fabricación no encontrada")
        
        # Generar tareas y materiales para esta OF
        tasks = generate_mock_mo_tasks(order_id, 5)
        
        # Agregar materiales a cada tarea
        for task in tasks:
            task["materials"] = generate_mock_mo_materials(task["IDMOTask"], get_articles_cache(), 3)
        
        order_detail = {
            **order,
            "tasks": tasks
        }
        
        return {
            "success": True,
            "data": order_detail
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching manufacturing order detail: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener detalle de orden")


@router.get("/manufacturing_orders/{order_id}/tasks")
async def get_mo_tasks(order_id: str) -> Dict[str, Any]:
    """
    Obtener tareas de una orden de fabricación
    """
    try:
        tasks = generate_mock_mo_tasks(order_id, 5)
        return {
            "success": True,
            "data": tasks
        }
    except Exception as e:
        logger.error(f"Error fetching MO tasks: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener tareas")


@router.get("/manufacturing_orders/situations")
async def get_mo_situations() -> Dict[str, Any]:
    """
    Obtener lista de situaciones posibles para órdenes de fabricación
    """
    situations = [
        {"code": "CREATED", "description": "Creada"},
        {"code": "PLANNED", "description": "Planificada"},
        {"code": "LAUNCHED", "description": "Lanzada"},
        {"code": "IN_PROGRESS", "description": "En Progreso"},
        {"code": "PAUSED", "description": "Pausada"},
        {"code": "COMPLETED", "description": "Completada"},
        {"code": "CLOSED", "description": "Cerrada"},
        {"code": "CANCELLED", "description": "Cancelada"}
    ]
    
    return {
        "success": True,
        "data": situations
    }
