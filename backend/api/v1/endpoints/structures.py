"""Endpoints para Estructuras de Productos (BOM)"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any, Optional
import logging

from ..utils.mock_data_extended import generate_mock_structures

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/structures")
async def get_structures(
    article_code: Optional[str] = Query(None, description="Filtrar por código de artículo")
) -> Dict[str, Any]:
    """
    Obtener todas las estructuras de productos
    """
    try:
        structures = generate_mock_structures(30)
        
        # Filtrar por artículo si se especifica
        if article_code:
            structures = [s for s in structures if s["article_code"] == article_code]
        
        # Calcular métricas
        total = len(structures)
        active = len([s for s in structures if s["is_active"]])
        
        return {
            "success": True,
            "data": {
                "structures": structures,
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
    Obtener detalle de una estructura específica
    """
    try:
        structures = generate_mock_structures(30)
        structure = next((s for s in structures if s["structure_id"] == structure_id), None)
        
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


@router.get("/structures/article/{article_code}/versions")
async def get_structure_versions(article_code: str) -> Dict[str, Any]:
    """
    Obtener todas las versiones de estructura para un artículo
    """
    try:
        structures = generate_mock_structures(30)
        versions = [s for s in structures if s["article_code"] == article_code]
        
        if not versions:
            raise HTTPException(status_code=404, detail="No se encontraron estructuras para este artículo")
        
        # Ordenar por versión
        versions.sort(key=lambda x: x["version"], reverse=True)
        
        return {
            "success": True,
            "data": {
                "article_code": article_code,
                "versions": versions,
                "active_version": next((v for v in versions if v["is_active"]), None)
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching structure versions: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener versiones")
