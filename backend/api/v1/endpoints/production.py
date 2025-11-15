"""Production Status Endpoints"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
import logging
from .kpis import get_mock_data

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/production_status")
async def get_production_status() -> Dict[str, Any]:
    """
    Obtener estado actual de producción
    """
    try:
        data = get_mock_data()
        manufacturing_orders = data["manufacturing_orders"]

        # Agrupar por estado
        by_status = {}
        for order in manufacturing_orders:
            status = order["status"]
            if status not in by_status:
                by_status[status] = []
            by_status[status].append(order)

        # Calcular métricas
        total_orders = len(manufacturing_orders)
        completed = len(by_status.get("COMPLETED", []))
        in_progress = len(by_status.get("IN_PROGRESS", []))
        planned = len(by_status.get("PLANNED", []))

        # Calcular progreso promedio
        avg_progress = sum(o["progress"] for o in manufacturing_orders) / total_orders if total_orders > 0 else 0

        # Eficiencia de producción
        efficiency = round((completed / total_orders * 100), 2) if total_orders > 0 else 0

        return {
            "success": True,
            "data": {
                "summary": {
                    "total_orders": total_orders,
                    "completed": completed,
                    "in_progress": in_progress,
                    "planned": planned,
                    "average_progress": round(avg_progress, 2)
                },
                "metrics": {
                    "efficiency": efficiency,
                    "on_schedule": round(85.5, 2),
                    "quality_rate": round(97.2, 2)
                },
                "orders": manufacturing_orders[:20]  # Primeras 20 órdenes
            }
        }

    except Exception as e:
        logger.error(f"Error obteniendo estado de producción: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))