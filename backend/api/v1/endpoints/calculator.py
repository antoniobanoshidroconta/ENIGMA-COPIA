"""Endpoints para Calculadora de Factibilidad"""

from fastapi import APIRouter, HTTPException, Query, Body, UploadFile, File
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
import logging
import csv
import io
from datetime import datetime, timezone

from ..utils.mock_data_comprehensive import (
    generate_calculator_simulation,
    generate_mock_articles,
    generate_mock_structures,
    generate_mock_stock,
    generate_mock_purchase_orders,
    generate_mock_manufacturing_orders,
    generate_mock_warehouses
)

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache de datos
_articles_cache = None
_structures_cache = None
_stock_cache = None


def get_articles_cache():
    global _articles_cache
    if _articles_cache is None:
        _articles_cache = generate_mock_articles(50)
    return _articles_cache


def get_structures_cache():
    global _structures_cache
    if _structures_cache is None:
        from ..utils.mock_data_comprehensive import generate_mock_warehouses
        _structures_cache = generate_mock_structures(get_articles_cache(), 20)
    return _structures_cache


def get_stock_cache():
    global _stock_cache
    if _stock_cache is None:
        from ..utils.mock_data_comprehensive import generate_mock_warehouses
        warehouses = generate_mock_warehouses()
        _stock_cache = generate_mock_stock(get_articles_cache(), warehouses)
    return _stock_cache


class CalculatorRequest(BaseModel):
    article_id: str
    quantity: float


@router.post("/calculator/simulate")
async def simulate_production(request: CalculatorRequest) -> Dict[str, Any]:
    """
    Simular factibilidad de producción para un artículo y cantidad
    """
    try:
        articles = get_articles_cache()
        article = next((a for a in articles if a["IDArticle"] == request.article_id), None)
        
        if not article:
            raise HTTPException(status_code=404, detail="Artículo no encontrado")
        
        # Generar simulación
        simulation = generate_calculator_simulation(request.article_id, request.quantity)
        
        return {
            "success": True,
            "data": {
                "article": article,
                "simulation": simulation
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error simulating production: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al simular producción")


@router.get("/calculator/articles")
async def get_calculator_articles(
    search: Optional[str] = Query(None, description="Buscar por código o descripción"),
    article_type: Optional[str] = Query(None, description="Filtrar por tipo")
) -> Dict[str, Any]:
    """
    Obtener artículos disponibles para simulación
    """
    try:
        articles = get_articles_cache()
        
        # Filtrar artículos
        filtered_articles = articles
        if search:
            search_lower = search.lower()
            filtered_articles = [
                a for a in filtered_articles
                if search_lower in a["CodArticle"].lower() or search_lower in a["Description"].lower()
            ]
        if article_type:
            filtered_articles = [a for a in filtered_articles if a["ArticleType"] == article_type]
        
        return {
            "success": True,
            "data": {
                "articles": filtered_articles[:50],  # Limitar resultados
                "total": len(filtered_articles)
            }
        }
    except Exception as e:
        logger.error(f"Error fetching calculator articles: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener artículos")


@router.get("/calculator/stock_balance")
async def get_stock_balance() -> Dict[str, Any]:
    """
    Obtener balance de stock actual (resumen)
    """
    try:
        stock = get_stock_cache()
        articles = get_articles_cache()
        
        # Agrupar stock por artículo
        stock_summary = {}
        for stock_entry in stock:
            article_id = stock_entry["IDArticle"]
            if article_id not in stock_summary:
                article = next((a for a in articles if a["IDArticle"] == article_id), None)
                stock_summary[article_id] = {
                    "IDArticle": article_id,
                    "Description": article["Description"] if article else "Desconocido",
                    "TotalQuantity": 0,
                    "TotalAvailable": 0,
                    "TotalValue": 0
                }
            
            stock_summary[article_id]["TotalQuantity"] += stock_entry["Quantity"]
            stock_summary[article_id]["TotalAvailable"] += stock_entry["AvailableQuantity"]
            stock_summary[article_id]["TotalValue"] += stock_entry["TotalValue"]
        
        # Convertir a lista
        stock_list = list(stock_summary.values())
        
        # Identificar artículos con stock bajo
        low_stock = [s for s in stock_list if s["TotalAvailable"] < 50]
        
        return {
            "success": True,
            "data": {
                "stock": stock_list[:100],  # Limitar resultados
                "total_items": len(stock_list),
                "low_stock_count": len(low_stock),
                "total_value": sum(s["TotalValue"] for s in stock_list)
            }
        }
    except Exception as e:
        logger.error(f"Error fetching stock balance: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener balance de stock")
