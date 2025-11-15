"""KPIs mejorados con datos extendidos"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any
import logging
from ..utils.enhanced_mock_data import (
    generate_mock_clientes,
    generate_mock_comerciales,
    generate_enhanced_articles,
    generate_enhanced_sales_orders
)
from ..utils.mock_data import (
    generate_mock_warehouses,
    generate_mock_stock,
    generate_mock_purchase_orders,
    generate_mock_manufacturing_orders
)

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache mejorado
_enhanced_cache = None


def get_enhanced_data():
    """Obtener datos mock mejorados"""
    global _enhanced_cache
    if _enhanced_cache is None:
        clientes = generate_mock_clientes(20)
        comerciales = generate_mock_comerciales(8)
        warehouses = generate_mock_warehouses()
        articles = generate_enhanced_articles(50)
        stocks = generate_mock_stock(articles, warehouses)
        purchase_headers, purchase_lines = generate_mock_purchase_orders(articles, 30)
        sales_headers, sales_lines = generate_enhanced_sales_orders(articles, clientes, comerciales, 40)
        manufacturing_orders = generate_mock_manufacturing_orders(articles, 20)
        
        _enhanced_cache = {
            "clientes": clientes,
            "comerciales": comerciales,
            "warehouses": warehouses,
            "articles": articles,
            "stocks": stocks,
            "purchase_headers": purchase_headers,
            "purchase_lines": purchase_lines,
            "sales_headers": sales_headers,
            "sales_lines": sales_lines,
            "manufacturing_orders": manufacturing_orders
        }
    return _enhanced_cache


@router.get("/enhanced/kpis")
async def get_enhanced_kpis() -> Dict[str, Any]:
    """
    KPIs mejorados con tipos de pedido
    """
    try:
        data = get_enhanced_data()
        
        # KPIs por tipo de pedido
        pedidos_obra = [h for h in data["sales_headers"] if h["order_type"] == "OBRA"]
        pedidos_diadia = [h for h in data["sales_headers"] if h["order_type"] == "DIA/DIA"]
        
        # KPIs generales
        total_articles = len(data["articles"])
        total_stock_value = sum(
            stock["quantity"] * next(
                (art["unit_price"] for art in data["articles"] if art["article_id"] == stock["article_id"]),
                0
            )
            for stock in data["stocks"]
        )
        
        # KPIs por familia de artículos
        by_family = {}
        for article in data["articles"]:
            family = article["family"]
            if family not in by_family:
                by_family[family] = {"count": 0, "subcategories": set()}
            by_family[family]["count"] += 1
            by_family[family]["subcategories"].add(article["subcategory"])
        
        family_summary = [
            {"family": k, "count": v["count"], "subcategories": len(v["subcategories"])}
            for k, v in by_family.items()
        ]
        
        return {
            "success": True,
            "data": {
                "overview": {
                    "total_articles": total_articles,
                    "total_stock_value": round(total_stock_value, 2),
                    "active_warehouses": len(data["warehouses"]),
                    "total_clientes": len(data["clientes"]),
                    "total_comerciales": len(data["comerciales"])
                },
                "orders_by_type": {
                    "obra": {
                        "count": len(pedidos_obra),
                        "total_value": sum(h["total_amount"] for h in pedidos_obra),
                        "avg_value": sum(h["total_amount"] for h in pedidos_obra) / len(pedidos_obra) if pedidos_obra else 0
                    },
                    "diadia": {
                        "count": len(pedidos_diadia),
                        "total_value": sum(h["total_amount"] for h in pedidos_diadia),
                        "avg_value": sum(h["total_amount"] for h in pedidos_diadia) / len(pedidos_diadia) if pedidos_diadia else 0
                    }
                },
                "articles_by_family": family_summary
            }
        }
        
    except Exception as e:
        logger.error(f"Error en KPIs mejorados: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))