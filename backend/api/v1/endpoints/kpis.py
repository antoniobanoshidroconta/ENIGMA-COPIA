"""KPIs Endpoints"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
import logging
from ..utils.mock_data import (
    generate_mock_articles,
    generate_mock_stock,
    generate_mock_warehouses,
    generate_mock_purchase_orders,
    generate_mock_sales_orders,
    generate_mock_manufacturing_orders
)

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache de datos mock
_mock_cache = None


def get_mock_data():
    """Obtener datos mock cacheados"""
    global _mock_cache
    if _mock_cache is None:
        warehouses = generate_mock_warehouses()
        articles = generate_mock_articles(50)
        stocks = generate_mock_stock(articles, warehouses)
        purchase_headers, purchase_lines = generate_mock_purchase_orders(articles, 30)
        sales_headers, sales_lines = generate_mock_sales_orders(articles, 40)
        manufacturing_orders = generate_mock_manufacturing_orders(articles, 20)

        _mock_cache = {
            "warehouses": warehouses,
            "articles": articles,
            "stocks": stocks,
            "purchase_headers": purchase_headers,
            "purchase_lines": purchase_lines,
            "sales_headers": sales_headers,
            "sales_lines": sales_lines,
            "manufacturing_orders": manufacturing_orders
        }
    return _mock_cache


@router.get("/kpis")
async def get_kpis() -> Dict[str, Any]:
    """
    Obtener KPIs principales del sistema ENIGMA
    """
    try:
        data = get_mock_data()

        # Calcular KPIs
        total_articles = len(data["articles"])
        total_stock_value = sum(
            stock["quantity"] * next(
                (art["unit_price"] for art in data["articles"] if art["article_id"] == stock["article_id"]),
                0
            )
            for stock in data["stocks"]
        )

        pending_sales = len([h for h in data["sales_headers"] if h["status"] in ["PENDING", "CONFIRMED"]])
        pending_purchases = len([h for h in data["purchase_headers"] if h["status"] in ["PENDING", "CONFIRMED"]])

        in_progress_manufacturing = len(
            [o for o in data["manufacturing_orders"] if o["status"] == "IN_PROGRESS"]
        )

        # Calcular rotación de inventario
        total_sales_value = sum(h["total_amount"] for h in data["sales_headers"])
        inventory_turnover = round(total_sales_value / total_stock_value, 2) if total_stock_value > 0 else 0

        # Fill rate
        total_demanded = sum(line["quantity"] for line in data["sales_lines"])
        total_shipped = sum(line["shipped_qty"] for line in data["sales_lines"])
        fill_rate = round((total_shipped / total_demanded * 100), 2) if total_demanded > 0 else 0

        # On-time delivery
        from datetime import date
        today = date.today()
        on_time_orders = len([
            h for h in data["sales_headers"]
            if h["status"] == "DELIVERED" and
            date.fromisoformat(h["delivery_date"]) >= today
        ])
        total_delivered = len([h for h in data["sales_headers"] if h["status"] == "DELIVERED"])
        on_time_delivery = round((on_time_orders / total_delivered * 100), 2) if total_delivered > 0 else 0

        return {
            "success": True,
            "data": {
                "overview": {
                    "total_articles": total_articles,
                    "total_stock_value": round(total_stock_value, 2),
                    "active_warehouses": len(data["warehouses"]),
                    "pending_sales_orders": pending_sales,
                    "pending_purchase_orders": pending_purchases,
                    "manufacturing_in_progress": in_progress_manufacturing
                },
                "performance": {
                    "inventory_turnover": inventory_turnover,
                    "fill_rate": fill_rate,
                    "on_time_delivery": on_time_delivery
                },
                "trends": {
                    "sales_growth": 12.5,
                    "stock_level_trend": "stable",
                    "order_fulfillment_trend": "improving"
                }
            }
        }

    except Exception as e:
        logger.error(f"Error calculando KPIs: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))