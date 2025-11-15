"""Search Endpoints"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any, List
import logging
from .kpis import get_mock_data

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/search")
async def search(
    query: str = Query(..., description="Término de búsqueda"),
    search_type: str = Query("all", description="Tipo: all, articles, orders, manufacturing")
) -> Dict[str, Any]:
    """
    Búsqueda global en el sistema
    """
    try:
        data = get_mock_data()
        query_lower = query.lower()
        results = {
            "articles": [],
            "sales_orders": [],
            "purchase_orders": [],
            "manufacturing_orders": []
        }

        # Buscar en artículos
        if search_type in ["all", "articles"]:
            for article in data["articles"]:
                if (
                    query_lower in article["article_code"].lower() or
                    query_lower in article["description"].lower() or
                    query_lower in article["family"].lower()
                ):
                    results["articles"].append(article)

        # Buscar en pedidos de venta
        if search_type in ["all", "orders"]:
            for order in data["sales_headers"]:
                if (
                    query_lower in order["order_id"].lower() or
                    query_lower in order["customer_name"].lower()
                ):
                    results["sales_orders"].append(order)

            # Buscar en pedidos de compra
            for order in data["purchase_headers"]:
                if (
                    query_lower in order["order_id"].lower() or
                    query_lower in order["supplier_name"].lower()
                ):
                    results["purchase_orders"].append(order)

        # Buscar en órdenes de fabricación
        if search_type in ["all", "manufacturing"]:
            for order in data["manufacturing_orders"]:
                if (
                    query_lower in order["fab_order_id"].lower() or
                    query_lower in order["article_code"].lower() or
                    query_lower in order["description"].lower()
                ):
                    results["manufacturing_orders"].append(order)

        total_results = sum(len(v) for v in results.values())

        return {
            "success": True,
            "data": {
                "query": query,
                "search_type": search_type,
                "total_results": total_results,
                "results": results
            }
        }

    except Exception as e:
        logger.error(f"Error en búsqueda: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))