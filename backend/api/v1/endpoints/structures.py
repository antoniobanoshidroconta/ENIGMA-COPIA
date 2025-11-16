"""Endpoints para Estructuras de Productos (BOM)"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any, Optional
import logging

from ..utils.mock_data_comprehensive import (
    generate_mock_structures,
    generate_mock_articles
)

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache de datos
_articles_cache = None
_structures_cache = None


def get_articles_cache():
    global _articles_cache
    if _articles_cache is None:
        _articles_cache = generate_mock_articles(50)
    return _articles_cache


def get_structures_cache():
    global _structures_cache
    if _structures_cache is None:
        _structures_cache = generate_mock_structures(get_articles_cache(), 20)
    return _structures_cache


@router.get("/structures")
async def get_structures(
    article_id: Optional[str] = Query(None, description="Filtrar por ID de artículo"),
    active_only: bool = Query(False, description="Solo estructuras activas")
) -> Dict[str, Any]:
    """
    Obtener todas las estructuras de productos (BOM)
    """
    try:
        structures = get_structures_cache()
        
        # Filtrar por artículo si se especifica
        filtered_structures = structures
        if article_id:
            filtered_structures = [s for s in filtered_structures if s["IDArticle"] == article_id]
        if active_only:
            filtered_structures = [s for s in filtered_structures if s["Active"]]
        
        # Calcular métricas
        total = len(filtered_structures)
        active = len([s for s in filtered_structures if s["Active"]])
        
        return {
            "success": True,
            "data": {
                "structures": filtered_structures,
                "total": total,
                "metrics": {
                    "total": total,
                    "active": active,
                    "inactive": total - active
                }
            }
        }
    except Exception as e:
        logger.error(f"Error fetching structures: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener estructuras")


@router.get("/structures/{structure_id}")
async def get_structure_detail(structure_id: str) -> Dict[str, Any]:
    """
    Obtener detalle completo de una estructura específica
    """
    try:
        structures = get_structures_cache()
        structure = next((s for s in structures if s["IDStructure"] == structure_id), None)
        
        if not structure:
            raise HTTPException(status_code=404, detail="Estructura no encontrada")
        
        return {
            "success": True,
            "data": structure
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching structure detail: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener detalle de estructura")


@router.get("/structures/article/{article_id}/versions")
async def get_structure_versions(article_id: str) -> Dict[str, Any]:
    """
    Obtener todas las versiones de estructura para un artículo
    """
    try:
        structures = get_structures_cache()
        versions = [s for s in structures if s["IDArticle"] == article_id]
        
        if not versions:
            raise HTTPException(status_code=404, detail="No se encontraron estructuras para este artículo")
        
        # Ordenar por versión
        versions.sort(key=lambda x: x["Version"], reverse=True)
        
        active_version = next((v for v in versions if v["Active"]), None)
        
        return {
            "success": True,
            "data": {
                "article_id": article_id,
                "versions": versions,
                "total_versions": len(versions),
                "active_version": active_version
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching structure versions: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener versiones")
