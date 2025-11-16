"""Endpoints para Stock y Balance"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any, Optional
import logging

from ..utils.mock_data_comprehensive import (
    generate_mock_articles,
    generate_mock_stock,
    generate_mock_warehouses
)

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache de datos
_articles_cache = None
_warehouses_cache = None
_stock_cache = None


def get_articles_cache():
    global _articles_cache
    if _articles_cache is None:
        _articles_cache = generate_mock_articles(50)
    return _articles_cache


def get_warehouses_cache():
    global _warehouses_cache
    if _warehouses_cache is None:
        _warehouses_cache = generate_mock_warehouses()
    return _warehouses_cache


def get_stock_cache():
    global _stock_cache
    if _stock_cache is None:
        _stock_cache = generate_mock_stock(get_articles_cache(), get_warehouses_cache())
    return _stock_cache


@router.get("/stock")
async def get_stock(
    warehouse_id: Optional[str] = Query(None, description="Filtrar por almacén"),
    article_id: Optional[str] = Query(None, description="Filtrar por artículo"),
    low_stock_only: bool = Query(False, description="Solo mostrar stock bajo")
) -> Dict[str, Any]:
    """
    Obtener balance de stock con filtros
    """
    try:
        stock = get_stock_cache()
        articles = get_articles_cache()
        
        # Aplicar filtros
        filtered_stock = stock
        if warehouse_id:
            filtered_stock = [s for s in filtered_stock if s["IDWarehouse"] == warehouse_id]
        if article_id:
            filtered_stock = [s for s in filtered_stock if s["IDArticle"] == article_id]
        if low_stock_only:
            filtered_stock = [s for s in filtered_stock if s["AvailableQuantity"] < s["MinimumStock"]]
        
        # Enriquecer con información del artículo
        enriched_stock = []
        for stock_entry in filtered_stock:
            article = next((a for a in articles if a["IDArticle"] == stock_entry["IDArticle"]), None)
            enriched_stock.append({
                **stock_entry,
                "ArticleDescription": article["Description"] if article else "Desconocido",
                "ArticleCode": article["CodArticle"] if article else "N/A"
            })
        
        # Calcular métricas
        total_items = len(enriched_stock)
        low_stock_items = len([s for s in enriched_stock if s["AvailableQuantity"] < s["MinimumStock"]])
        total_value = sum(s["TotalValue"] for s in enriched_stock)
        
        return {
            "success": True,
            "data": {
                "stock": enriched_stock,
                "total": total_items,
                "metrics": {
                    "total_items": total_items,
                    "low_stock_items": low_stock_items,
                    "total_value": round(total_value, 2)
                }
            }
        }
    except Exception as e:
        logger.error(f"Error fetching stock: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener stock")


@router.get("/stock/balance")
async def get_stock_balance() -> Dict[str, Any]:
    """
    Obtener balance de stock agrupado por artículo
    """
    try:
        stock = get_stock_cache()
        articles = get_articles_cache()
        
        # Agrupar stock por artículo
        stock_by_article = {}
        for stock_entry in stock:
            article_id = stock_entry["IDArticle"]
            if article_id not in stock_by_article:
                article = next((a for a in articles if a["IDArticle"] == article_id), None)
                stock_by_article[article_id] = {
                    "IDArticle": article_id,
                    "CodArticle": article["CodArticle"] if article else "N/A",
                    "Description": article["Description"] if article else "Desconocido",
                    "ArticleType": article["ArticleType"] if article else "N/A",
                    "TotalQuantity": 0,
                    "TotalReserved": 0,
                    "TotalAvailable": 0,
                    "TotalValue": 0,
                    "Warehouses": []
                }
            
            stock_by_article[article_id]["TotalQuantity"] += stock_entry["Quantity"]
            stock_by_article[article_id]["TotalReserved"] += stock_entry["ReservedQuantity"]
            stock_by_article[article_id]["TotalAvailable"] += stock_entry["AvailableQuantity"]
            stock_by_article[article_id]["TotalValue"] += stock_entry["TotalValue"]
            stock_by_article[article_id]["Warehouses"].append({
                "IDWarehouse": stock_entry["IDWarehouse"],
                "Quantity": stock_entry["Quantity"],
                "Available": stock_entry["AvailableQuantity"]
            })
        
        balance_list = list(stock_by_article.values())
        
        # Identificar críticos
        low_stock = [b for b in balance_list if b["TotalAvailable"] < 50]
        out_of_stock = [b for b in balance_list if b["TotalAvailable"] <= 0]
        
        return {
            "success": True,
            "data": {
                "balance": balance_list,
                "total_articles": len(balance_list),
                "metrics": {
                    "total_articles": len(balance_list),
                    "low_stock": len(low_stock),
                    "out_of_stock": len(out_of_stock),
                    "total_value": round(sum(b["TotalValue"] for b in balance_list), 2)
                }
            }
        }
    except Exception as e:
        logger.error(f"Error fetching stock balance: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener balance de stock")


@router.get("/warehouses")
async def get_warehouses() -> Dict[str, Any]:
    """
    Obtener lista de almacenes
    """
    try:
        warehouses = get_warehouses_cache()
        active_warehouses = [w for w in warehouses if w["Active"]]
        
        return {
            "success": True,
            "data": {
                "warehouses": warehouses,
                "total": len(warehouses),
                "active": len(active_warehouses)
            }
        }
    except Exception as e:
        logger.error(f"Error fetching warehouses: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener almacenes")


@router.get("/articles")
async def get_articles(
    search: Optional[str] = Query(None, description="Buscar por código o descripción"),
    article_type: Optional[str] = Query(None, description="Filtrar por tipo"),
    active_only: bool = Query(True, description="Solo artículos activos")
) -> Dict[str, Any]:
    """
    Obtener lista de artículos con filtros
    """
    try:
        articles = get_articles_cache()
        
        # Aplicar filtros
        filtered_articles = articles
        if active_only:
            filtered_articles = [a for a in filtered_articles if a["Active"]]
        if article_type:
            filtered_articles = [a for a in filtered_articles if a["ArticleType"] == article_type]
        if search:
            search_lower = search.lower()
            filtered_articles = [
                a for a in filtered_articles
                if search_lower in a["CodArticle"].lower() or search_lower in a["Description"].lower()
            ]
        
        return {
            "success": True,
            "data": {
                "articles": filtered_articles[:100],  # Limitar resultados
                "total": len(filtered_articles)
            }
        }
    except Exception as e:
        logger.error(f"Error fetching articles: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener artículos")
