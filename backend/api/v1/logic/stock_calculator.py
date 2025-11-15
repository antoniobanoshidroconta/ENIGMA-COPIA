"""Lógica de cálculo de disponibilidad de stock"""

from typing import List, Dict, Any, Optional
from datetime import datetime, date, timedelta
import logging

logger = logging.getLogger(__name__)


def calculate_physical_stock(
    stocks: List[Dict[str, Any]],
    article_id: str,
    warehouse_id: Optional[str] = None
) -> float:
    """
    Calcular stock físico disponible

    Args:
        stocks: Lista de registros de stock
        article_id: ID del artículo
        warehouse_id: ID del almacén (opcional)

    Returns:
        Cantidad total física disponible
    """
    total = 0.0
    for stock in stocks:
        if stock.get("article_id") == article_id:
            if warehouse_id is None or stock.get("warehouse_id") == warehouse_id:
                total += stock.get("quantity", 0)

    logger.info(f"Stock físico calculado para {article_id}: {total}")
    return total


def calculate_incoming_supply(
    purchase_orders: List[Dict[str, Any]],
    article_id: str,
    horizon_days: int = 90
) -> Dict[str, Any]:
    """
    Calcular suministro entrante (pedidos de compra)

    Args:
        purchase_orders: Líneas de pedidos de compra
        article_id: ID del artículo
        horizon_days: Horizonte de planificación en días

    Returns:
        Dict con total y detalles por fecha
    """
    total_incoming = 0.0
    incoming_by_date = {}
    cutoff_date = date.today() + timedelta(days=horizon_days)

    for order_line in purchase_orders:
        if order_line.get("article_id") != article_id:
            continue

        if order_line.get("status") in ["CANCELLED", "RECEIVED"]:
            continue

        expected_date = order_line.get("expected_date")
        if isinstance(expected_date, str):
            expected_date = datetime.fromisoformat(expected_date).date()

        if expected_date <= cutoff_date:
            pending_qty = order_line.get("quantity", 0) - order_line.get("received_qty", 0)
            total_incoming += pending_qty

            date_key = expected_date.isoformat()
            if date_key not in incoming_by_date:
                incoming_by_date[date_key] = 0
            incoming_by_date[date_key] += pending_qty

    logger.info(f"Suministro entrante para {article_id}: {total_incoming}")
    return {
        "total": total_incoming,
        "by_date": incoming_by_date
    }


def calculate_committed_demand(
    sales_orders: List[Dict[str, Any]],
    manufacturing_orders: List[Dict[str, Any]],
    article_id: str,
    horizon_days: int = 90
) -> Dict[str, Any]:
    """
    Calcular demanda comprometida (pedidos de venta + órdenes de fabricación)

    Args:
        sales_orders: Líneas de pedidos de venta
        manufacturing_orders: Órdenes de fabricación
        article_id: ID del artículo
        horizon_days: Horizonte de planificación

    Returns:
        Dict con total y detalles por fecha
    """
    total_demand = 0.0
    demand_by_date = {}
    cutoff_date = date.today() + timedelta(days=horizon_days)

    # Demanda de pedidos de venta
    for order_line in sales_orders:
        if order_line.get("article_id") != article_id:
            continue

        if order_line.get("status") in ["CANCELLED", "DELIVERED"]:
            continue

        pending_qty = order_line.get("quantity", 0) - order_line.get("shipped_qty", 0)
        total_demand += pending_qty

    # Demanda de órdenes de fabricación (como producto terminado)
    for mfg_order in manufacturing_orders:
        if mfg_order.get("article_id") != article_id:
            continue

        if mfg_order.get("status") in ["CANCELLED", "COMPLETED"]:
            continue

        pending_qty = mfg_order.get("quantity", 0)
        total_demand += pending_qty

    logger.info(f"Demanda comprometida para {article_id}: {total_demand}")
    return {
        "total": total_demand,
        "by_date": demand_by_date
    }


def calculate_net_availability_and_safety_balance(
    physical_stock: float,
    incoming_supply: float,
    committed_demand: float,
    safety_stock: float
) -> Dict[str, Any]:
    """
    Calcular disponibilidad neta y balance de seguridad

    Args:
        physical_stock: Stock físico actual
        incoming_supply: Suministro entrante
        committed_demand: Demanda comprometida
        safety_stock: Stock de seguridad definido

    Returns:
        Dict con métricas calculadas
    """
    net_availability = physical_stock + incoming_supply - committed_demand
    safety_balance = net_availability - safety_stock

    status = "OK"
    if safety_balance < 0:
        status = "CRITICAL"
    elif safety_balance < safety_stock * 0.5:
        status = "WARNING"

    return {
        "physical_stock": physical_stock,
        "incoming_supply": incoming_supply,
        "committed_demand": committed_demand,
        "net_availability": net_availability,
        "safety_stock": safety_stock,
        "safety_balance": safety_balance,
        "status": status
    }


from typing import Optional