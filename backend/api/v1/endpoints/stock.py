"""Endpoints para Stock y Balance"""

from fastapi import APIRouter, HTTPException, Query, UploadFile, File
from typing import Dict, Any, Optional
import logging
import csv
import io
from datetime import datetime, timezone
import uuid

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


@router.get("/stock/attributes")
async def get_stock_attributes() -> Dict[str, Any]:
    """
    Obtener valores únicos de atributos para filtros
    """
    try:
        articles = get_articles_cache()
        
        attribute1_values = sorted(set(a.get("Attribute1", "") for a in articles if a.get("Attribute1")))
        attribute2_values = sorted(set(a.get("Attribute2", "") for a in articles if a.get("Attribute2")))
        attribute3_values = sorted(set(a.get("Attribute3", "") for a in articles if a.get("Attribute3")))
        
        return {
            "success": True,
            "data": {
                "attribute1": attribute1_values,
                "attribute2": attribute2_values,
                "attribute3": attribute3_values
            }
        }
    except Exception as e:
        logger.error(f"Error fetching attributes: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener atributos")


@router.get("/stock")
async def get_stock(
    warehouse_id: Optional[str] = Query(None, description="Filtrar por almacén"),
    article_id: Optional[str] = Query(None, description="Filtrar por artículo"),
    low_stock_only: bool = Query(False, description="Solo mostrar stock bajo"),
    attribute1: Optional[str] = Query(None, description="Filtrar por Atributo 1"),
    attribute2: Optional[str] = Query(None, description="Filtrar por Atributo 2"),
    attribute3: Optional[str] = Query(None, description="Filtrar por Atributo 3")
) -> Dict[str, Any]:
    """
    Obtener balance de stock con filtros
    """
    try:
        stock = get_stock_cache()
        articles = get_articles_cache()
        
        # Crear dict de artículos para acceso rápido
        articles_dict = {a["IDArticle"]: a for a in articles}
        
        # Aplicar filtros
        filtered_stock = stock
        if warehouse_id:
            filtered_stock = [s for s in filtered_stock if s["IDWarehouse"] == warehouse_id]
        if article_id:
            filtered_stock = [s for s in filtered_stock if s["IDArticle"] == article_id]
        if low_stock_only:
            filtered_stock = [s for s in filtered_stock if s["AvailableQuantity"] < s["MinimumStock"]]
        
        # Filtrar por atributos
        if attribute1 or attribute2 or attribute3:
            filtered_stock = [
                s for s in filtered_stock
                if (not attribute1 or articles_dict.get(s["IDArticle"], {}).get("Attribute1") == attribute1) and
                   (not attribute2 or articles_dict.get(s["IDArticle"], {}).get("Attribute2") == attribute2) and
                   (not attribute3 or articles_dict.get(s["IDArticle"], {}).get("Attribute3") == attribute3)
            ]
        
        # Enriquecer con información del artículo
        enriched_stock = []
        for stock_entry in filtered_stock:
            article = articles_dict.get(stock_entry["IDArticle"])
            enriched_stock.append({
                **stock_entry,
                "ArticleDescription": article["Description"] if article else "Desconocido",
                "ArticleCode": article["CodArticle"] if article else "N/A",
                "Attribute1": article.get("Attribute1", "") if article else "",
                "Attribute2": article.get("Attribute2", "") if article else "",
                "Attribute3": article.get("Attribute3", "") if article else ""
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



@router.get("/stock/ai_purchase_proposal")
async def get_ai_purchase_proposal() -> Dict[str, Any]:
    """
    Generar propuesta de compra inteligente usando IA (Gemini)
    Analiza balance de stock, histórico de consumo y genera sugerencias
    """
    try:
        import os
        from dotenv import load_dotenv
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        import asyncio
        
        load_dotenv()
        
        # Obtener datos de stock
        stock = get_stock_cache()
        articles = get_articles_cache()
        
        # Identificar artículos bajo balance
        low_stock_items = []
        for stock_entry in stock:
            if stock_entry["AvailableQuantity"] < stock_entry["MinimumStock"]:
                article = next((a for a in articles if a["IDArticle"] == stock_entry["IDArticle"]), None)
                if article:
                    deficit = stock_entry["MinimumStock"] - stock_entry["AvailableQuantity"]
                    low_stock_items.append({
                        "article_code": article["CodArticle"],
                        "description": article["Description"],
                        "current_stock": stock_entry["AvailableQuantity"],
                        "minimum_stock": stock_entry["MinimumStock"],
                        "deficit": deficit,
                        "warehouse": stock_entry["IDWarehouse"]
                    })
        
        if not low_stock_items:
            return {
                "success": True,
                "data": {
                    "proposal": "Todos los artículos están en balance óptimo. No se requieren compras urgentes.",
                    "items_analyzed": len(stock),
                    "items_requiring_purchase": 0,
                    "recommendations": []
                }
            }
        
        # Preparar contexto para IA
        context = f"""Eres un experto en gestión de inventario y compras. Analiza el siguiente balance de stock y genera recomendaciones de compra.

ARTÍCULOS BAJO BALANCE ({len(low_stock_items)} items):

"""
        for item in low_stock_items[:10]:  # Limitar a 10 items para el prompt
            context += f"- {item['article_code']}: {item['description']}\n"
            context += f"  Stock actual: {item['current_stock']}, Mínimo: {item['minimum_stock']}, Déficit: {item['deficit']} unidades\n"
        
        context += """

INSTRUCCIONES:
1. Prioriza los artículos con mayor déficit
2. Sugiere cantidad óptima de compra (considera lote mínimo y lead time estimado)
3. Recomienda 3-5 artículos más críticos
4. Sé conciso y específico

Formato de respuesta:
**Resumen:** [resumen ejecutivo]
**Prioridad Alta:**
- [artículo 1]: [cantidad sugerida] unidades - [razón]
**Recomendaciones adicionales:** [texto breve]
"""
        
        # Inicializar chat con Gemini
        api_key = os.getenv("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="API key no configurada")
        
        chat = LlmChat(
            api_key=api_key,
            session_id="stock_proposal_" + str(hash(tuple((item['article_code'] for item in low_stock_items[:5])))),
            system_message="Eres un experto en gestión de inventario y planificación de compras."
        ).with_model("gemini", "gemini-2.0-flash-exp")
        
        user_message = UserMessage(text=context)
        
        # Enviar mensaje y obtener respuesta
        response = await chat.send_message(user_message)
        
        return {
            "success": True,
            "data": {
                "proposal": response,
                "items_analyzed": len(stock),
                "items_requiring_purchase": len(low_stock_items),
                "critical_items": low_stock_items[:10],
                "generated_at": "2025-11-16T22:00:00Z"
            }
        }
        
    except Exception as e:
        logger.error(f"Error generating AI purchase proposal: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error al generar propuesta: {str(e)}")


@router.post("/stock/upload_csv")
async def upload_stock_csv(file: UploadFile = File(...)) -> Dict[str, Any]:
    """
    Cargar datos de stock desde CSV.
    Columnas: IDArticle, IDWarehouse, Quantity, MinimumStock, Location
    """
    try:
        if not file.filename.endswith('.csv'):
            raise HTTPException(status_code=400, detail="El archivo debe ser un CSV")
        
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
        sample = decoded[:1024]  # Muestra de los primeros 1024 caracteres
        try:
            delimiter = sniffer.sniff(sample).delimiter
            logger.info(f"Delimitador detectado: '{delimiter}'")
        except:
            delimiter = ','  # Por defecto coma
        
        csv_reader = csv.DictReader(io.StringIO(decoded), delimiter=delimiter)
        
        required_columns = {'IDArticle', 'IDWarehouse', 'Quantity', 'MinimumStock', 'Location'}
        if not required_columns.issubset(set(csv_reader.fieldnames or [])):
            raise HTTPException(
                status_code=400,
                detail=f"El CSV debe contener las columnas: {', '.join(required_columns)}"
            )
        
        stocks_created = 0
        errors = []
        
        for idx, row in enumerate(csv_reader, start=2):
            try:
                # Convertir formato español (coma decimal) a formato inglés (punto decimal)
                quantity_str = row['Quantity'].replace('.', '').replace(',', '.')  # 20.000,00 -> 20000.00
                min_stock_str = row['MinimumStock'].replace('.', '').replace(',', '.')
                
                quantity = float(quantity_str)
                min_stock = float(min_stock_str)
                
                stock_id = f"STK{uuid.uuid4().hex[:8].upper()}"
                
                # En producción aquí se insertaría en la base de datos
                logger.info(f"Stock creado: {stock_id} - Artículo: {row['IDArticle']}, Almacén: {row['IDWarehouse']}")
                stocks_created += 1
                
            except ValueError as e:
                errors.append(f"Línea {idx}: Error de formato - {str(e)}")
            except Exception as e:
                errors.append(f"Línea {idx}: {str(e)}")
        
        return {
            "success": True,
            "message": f"{stocks_created} registros de stock procesados correctamente",
            "data": {
                "stocks_created": stocks_created,
                "errors": errors,
                "total_rows": stocks_created + len(errors)
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error cargando CSV de stock: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error al procesar CSV: {str(e)}")

