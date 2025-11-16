"""Endpoints para Órdenes de Fabricación (OF)"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
import logging

from ..utils.mock_data_extended import generate_mock_manufacturing_orders

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/manufacturing_orders")
async def get_manufacturing_orders() -> Dict[str, Any]:
    """
    Obtener todas las órdenes de fabricación
    """
    try:
        orders = generate_mock_manufacturing_orders(20)
        
        # Calcular métricas
        total = len(orders)
        planned = len([o for o in orders if o["status"] == "PLANNED"])
        in_progress = len([o for o in orders if o["status"] == "IN_PROGRESS"])
        completed = len([o for o in orders if o["status"] == "COMPLETED"])
        
        return {
            "success": True,
            "data": {
                "orders": orders,
                "metrics": {
                    "total": total,
                    "planned": planned,
                    "in_progress": in_progress,
                    "completed": completed
                }
            }
        }
    except Exception as e:
        logger.error(f"Error fetching manufacturing orders: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener órdenes de fabricación")


@router.get("/manufacturing_orders/{order_id}")
async def get_manufacturing_order_detail(order_id: str) -> Dict[str, Any]:
    """
    Obtener detalle de una orden de fabricación específica
    """
    try:
        orders = generate_mock_manufacturing_orders(20)
        order = next((o for o in orders if o["order_id"] == order_id), None)
        
        if not order:
            raise HTTPException(status_code=404, detail="Orden de fabricación no encontrada")
        
        return {
            "success": True,
            "data": order
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching manufacturing order detail: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener detalle de orden")
