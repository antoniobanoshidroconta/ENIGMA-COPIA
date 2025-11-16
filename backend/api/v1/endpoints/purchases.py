"""Endpoints para Pedidos de Compra"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any
import logging

from ..utils.mock_data_extended import generate_mock_purchase_orders

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/purchases")
async def get_purchase_orders() -> Dict[str, Any]:
    """
    Obtener todos los pedidos de compra
    """
    try:
        orders = generate_mock_purchase_orders(25)
        
        # Calcular métricas
        total = len(orders)
        pending = len([o for o in orders if o["status"] == "PENDING"])
        confirmed = len([o for o in orders if o["status"] == "CONFIRMED"])
        partial = len([o for o in orders if o["status"] == "PARTIAL"])
        received = len([o for o in orders if o["status"] == "RECEIVED"])
        
        # Total pendiente de recibir
        total_pending_reception = sum(
            sum(line["pending_qty"] for line in order["lines"])
            for order in orders
        )
        
        return {
            "success": True,
            "data": {
                "orders": orders,
                "metrics": {
                    "total": total,
                    "pending": pending,
                    "confirmed": confirmed,
                    "partial": partial,
                    "received": received,
                    "total_pending_reception": total_pending_reception
                }
            }
        }
    except Exception as e:
        logger.error(f"Error fetching purchase orders: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener pedidos de compra")


@router.get("/purchases/{order_id}")
async def get_purchase_order_detail(order_id: str) -> Dict[str, Any]:
    """
    Obtener detalle de un pedido de compra específico
    """
    try:
        orders = generate_mock_purchase_orders(25)
        order = next((o for o in orders if o["order_id"] == order_id), None)
        
        if not order:
            raise HTTPException(status_code=404, detail="Pedido de compra no encontrado")
        
        return {
            "success": True,
            "data": order
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching purchase order detail: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener detalle de pedido")
