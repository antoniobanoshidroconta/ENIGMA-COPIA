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


@router.post("/calculator/analyze_csv")
async def analyze_material_availability(file: UploadFile = File(...)) -> Dict[str, Any]:
    """
    Analizar disponibilidad de materiales desde un archivo CSV.
    
    El CSV debe tener las columnas: CodArticle, Quantity
    Compara con stock actual, compras entrantes y necesidades de fabricación.
    """
    try:
        # Validar que sea un CSV
        if not file.filename.endswith('.csv'):
            raise HTTPException(status_code=400, detail="El archivo debe ser un CSV")
        
        # Leer contenido del archivo
        contents = await file.read()
        
        # Intentar múltiples codificaciones comunes
        decoded = None
        for encoding in ['utf-8', 'latin-1', 'iso-8859-1', 'cp1252', 'utf-8-sig']:
            try:
                decoded = contents.decode(encoding)
                logger.info(f"CSV decodificado exitosamente con {encoding}")
                break
            except UnicodeDecodeError:
                continue
        
        if decoded is None:
            raise HTTPException(status_code=400, detail="No se pudo decodificar el archivo CSV. Intenta guardarlo como UTF-8")
        
        # Detectar delimitador automáticamente (coma o punto y coma)
        sniffer = csv.Sniffer()
        sample = decoded[:1024]
        try:
            delimiter = sniffer.sniff(sample).delimiter
            logger.info(f"Delimitador detectado: '{delimiter}'")
        except:
            delimiter = ','
        
        csv_reader = csv.DictReader(io.StringIO(decoded), delimiter=delimiter)
        
        # Validar columnas requeridas
        required_columns = {'CodArticle', 'Quantity'}
        if not required_columns.issubset(set(csv_reader.fieldnames or [])):
            raise HTTPException(
                status_code=400, 
                detail=f"El CSV debe contener las columnas: {', '.join(required_columns)}"
            )
        
        # Obtener datos del sistema
        articles = get_articles_cache()
        stock = get_stock_cache()
        warehouses = generate_mock_warehouses()
        purchases = generate_mock_purchase_orders()
        manufacturing = generate_mock_manufacturing_orders(articles=articles)
        
        # Crear diccionarios de búsqueda rápida
        articles_by_code = {a["CodArticle"]: a for a in articles}
        
        # Agrupar stock por artículo
        stock_by_article = {}
        for s in stock:
            article_id = s["IDArticle"]
            if article_id not in stock_by_article:
                stock_by_article[article_id] = 0
            stock_by_article[article_id] += s["AvailableQuantity"]
        
        # Calcular compras entrantes por artículo
        purchases_by_article = {}
        for po in purchases:
            if po["Status"] in ["CONFIRMED", "IN_TRANSIT"]:
                for line in po.get("Lines", []):
                    article_id = line["IDArticle"]
                    pending_qty = line["Quantity"] - line.get("QuantityReceived", 0)
                    if article_id not in purchases_by_article:
                        purchases_by_article[article_id] = 0
                    purchases_by_article[article_id] += pending_qty
        
        # Calcular consumo por fabricación pendiente por artículo
        manufacturing_needs_by_article = {}
        for mo in manufacturing:
            if mo["Status"] in ["PENDING", "IN_PROGRESS"]:
                for line in mo.get("Lines", []):
                    article_id = line["IDArticle"]
                    pending_qty = line["Quantity"] - line.get("ProducedQuantity", 0)
                    if article_id not in manufacturing_needs_by_article:
                        manufacturing_needs_by_article[article_id] = 0
                    manufacturing_needs_by_article[article_id] += pending_qty
        
        # Procesar cada línea del CSV
        analysis_results = []
        total_items = 0
        items_with_deficit = 0
        items_sufficient = 0
        items_not_found = 0
        
        for row in csv_reader:
            total_items += 1
            cod_article = row['CodArticle'].strip()
            try:
                # Manejar formato español (coma decimal)
                qty_str = row['Quantity'].replace('.', '').replace(',', '.')
                requested_qty = float(qty_str)
            except ValueError:
                analysis_results.append({
                    "CodArticle": cod_article,
                    "Error": "Cantidad inválida",
                    "Status": "ERROR"
                })
                continue
            
            # Buscar artículo
            article = articles_by_code.get(cod_article)
            if not article:
                items_not_found += 1
                analysis_results.append({
                    "CodArticle": cod_article,
                    "RequestedQuantity": requested_qty,
                    "Error": "Artículo no encontrado",
                    "Status": "NOT_FOUND"
                })
                continue
            
            article_id = article["IDArticle"]
            
            # Obtener cantidades
            current_stock = stock_by_article.get(article_id, 0)
            incoming_purchases = purchases_by_article.get(article_id, 0)
            manufacturing_consumption = manufacturing_needs_by_article.get(article_id, 0)
            
            # Calcular disponibilidad total
            total_available = current_stock + incoming_purchases - manufacturing_consumption
            deficit = max(0, requested_qty - total_available)
            surplus = max(0, total_available - requested_qty)
            
            status = "SUFFICIENT" if deficit == 0 else "DEFICIT"
            if status == "SUFFICIENT":
                items_sufficient += 1
            else:
                items_with_deficit += 1
            
            analysis_results.append({
                "CodArticle": cod_article,
                "Description": article["Description"],
                "RequestedQuantity": requested_qty,
                "CurrentStock": current_stock,
                "IncomingPurchases": incoming_purchases,
                "ManufacturingConsumption": manufacturing_consumption,
                "TotalAvailable": total_available,
                "Deficit": deficit,
                "Surplus": surplus,
                "Status": status
            })
        
        return {
            "success": True,
            "data": {
                "summary": {
                    "total_items": total_items,
                    "items_sufficient": items_sufficient,
                    "items_with_deficit": items_with_deficit,
                    "items_not_found": items_not_found,
                    "analysis_date": datetime.now(timezone.utc).isoformat()
                },
                "results": analysis_results
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error analyzing CSV: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error al analizar CSV: {str(e)}")
