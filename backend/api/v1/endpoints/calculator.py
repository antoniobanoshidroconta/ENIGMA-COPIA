"""Endpoints para Calculadora de Factibilidad"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any
import logging

from ..utils.mock_data_extended import (
    generate_mock_structures,
    calculate_product_feasibility
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/calculator/feasibility")
async def calculate_feasibility(
    article_code: str = Query(..., description="Código del artículo a fabricar"),
    quantity: int = Query(..., gt=0, description="Cantidad a fabricar")
) -> Dict[str, Any]:
    """
    Calcular factibilidad de fabricación de un producto
    Verifica si hay materiales suficientes considerando balance actual
    """
    try:
        # Obtener estructuras
        structures = generate_mock_structures(30)
        
        # Balance de stock mock (en producción vendría del sistema real)
        stock_balance = {
            f"MAT{i:03d}": random.randint(0, 1000)
            for i in range(1, 51)
        }
        
        # Calcular factibilidad
        result = calculate_product_feasibility(
            article_code=article_code,
            quantity=quantity,
            structures=structures,
            stock_balance=stock_balance
        )
        
        return {
            "success": True,
            "data": {
                "article_code": article_code,
                "quantity_requested": quantity,
                **result
            }
        }
    except Exception as e:
        logger.error(f"Error calculating feasibility: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al calcular factibilidad")


@router.get("/calculator/search")
async def search_articles(
    query: str = Query(..., min_length=2, description="Término de búsqueda")
) -> Dict[str, Any]:
    """
    Buscar artículos por código o descripción
    """
    try:
        # En producción buscaría en la base de datos real
        # Por ahora generamos mock
        import random
        
        articles = [
            {
                "article_code": f"PROD-{i:04d}",
                "description": f"Producto Fabricado {i}",
                "has_structure": random.choice([True, False])
            }
            for i in range(1, 31)
        ]
        
        # Filtrar por query
        query_lower = query.lower()
        results = [
            a for a in articles
            if query_lower in a["article_code"].lower() or query_lower in a["description"].lower()
        ]
        
        return {
            "success": True,
            "data": {
                "query": query,
                "results": results[:10],  # Limitar a 10 resultados
                "total_found": len(results)
            }
        }
    except Exception as e:
        logger.error(f"Error searching articles: {str(e)}")
        raise HTTPException(status_code=500, detail="Error en búsqueda")


import random
