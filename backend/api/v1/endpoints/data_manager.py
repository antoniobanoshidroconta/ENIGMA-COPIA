"""
Endpoints para gestión de datos con MongoDB - Persistencia Real
"""
from fastapi import APIRouter, HTTPException, UploadFile, File, Query
from typing import Dict, Any, List
import logging
import csv
import io
import json
from datetime import datetime

from ..database import get_database

logger = logging.getLogger(__name__)
router = APIRouter()

# Colecciones válidas
VALID_COLLECTIONS = [
    "articles", "stock", "warehouses", "purchase_orders",
    "sales_orders", "bom_structure", "manufacturing_orders",
    "mo_tasks", "mo_materials"
]


@router.post("/upload_csv")
async def upload_csv_to_mongodb(
    file: UploadFile = File(...),
    target_collection: str = Query(..., description="Nombre de la colección destino")
) -> Dict[str, Any]:
    """
    Cargar CSV y guardar en MongoDB.
    
    Paso 1: Parsear CSV a JSON
    Paso 2: Borrar colección destino
    Paso 3: Insertar datos parseados
    """
    try:
        # Validar colección
        if target_collection not in VALID_COLLECTIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Colección inválida. Debe ser una de: {', '.join(VALID_COLLECTIONS)}"
            )
        
        # Validar archivo CSV
        if not file.filename.endswith('.csv'):
            raise HTTPException(status_code=400, detail="El archivo debe ser un CSV")
        
        # Leer y decodificar CSV
        contents = await file.read()
        
        # Intentar múltiples codificaciones
        decoded = None
        for encoding in ['utf-8', 'latin-1', 'iso-8859-1', 'cp1252', 'utf-8-sig']:
            try:
                decoded = contents.decode(encoding)
                logger.info(f"CSV decodificado con {encoding}")
                break
            except UnicodeDecodeError:
                continue
        
        if decoded is None:
            raise HTTPException(
                status_code=400,
                detail="No se pudo decodificar el archivo CSV"
            )
        
        # Detectar delimitador
        sniffer = csv.Sniffer()
        sample = decoded[:1024]
        try:
            delimiter = sniffer.sniff(sample).delimiter
        except:
            delimiter = ','
        
        logger.info(f"Delimitador detectado: '{delimiter}'")
        
        # PASO 1: Parsear CSV a JSON
        csv_reader = csv.DictReader(io.StringIO(decoded), delimiter=delimiter)
        parsed_rows = []
        
        for row_num, row in enumerate(csv_reader, start=2):
            # Eliminar filas vacías
            if not any(row.values()):
                continue
            
            # Limpiar datos - convertir formato español a inglés para números
            cleaned_row = {}
            for key, value in row.items():
                if value and value.strip():
                    # Intentar convertir números (formato español)
                    try:
                        # Si tiene coma o punto, intentar conversión numérica
                        if ',' in str(value) or '.' in str(value):
                            # Convertir formato español a inglés
                            numeric_value = str(value).replace('.', '').replace(',', '.')
                            try:
                                # Intentar como float
                                cleaned_row[key] = float(numeric_value)
                            except:
                                # Si falla, dejar como string
                                cleaned_row[key] = value.strip()
                        else:
                            cleaned_row[key] = value.strip()
                    except:
                        cleaned_row[key] = value.strip()
                else:
                    cleaned_row[key] = None
            
            parsed_rows.append(cleaned_row)
        
        if not parsed_rows:
            raise HTTPException(
                status_code=400,
                detail="El CSV no contiene datos válidos"
            )
        
        logger.info(f"CSV parseado: {len(parsed_rows)} filas")
        
        # PASO 2: Borrar colección destino
        db = get_database()
        collection = db[target_collection]
        
        delete_result = await collection.delete_many({})
        logger.info(f"Colección '{target_collection}' limpiada: {delete_result.deleted_count} documentos eliminados")
        
        # PASO 3: Insertar datos parseados
        insert_result = await collection.insert_many(parsed_rows)
        inserted_count = len(insert_result.inserted_ids)
        
        logger.info(f"✅ {inserted_count} documentos insertados en '{target_collection}'")
        
        return {
            "status": "ok",
            "inserted": inserted_count,
            "collection": target_collection,
            "message": f"{inserted_count} registros cargados exitosamente en {target_collection}"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error cargando CSV a MongoDB: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error procesando CSV: {str(e)}")


@router.get("/get_data")
async def get_data_from_collection(
    collection: str = Query(..., description="Nombre de la colección")
) -> Dict[str, Any]:
    """
    Obtener todos los datos de una colección MongoDB.
    """
    try:
        # Validar colección
        if collection not in VALID_COLLECTIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Colección inválida. Debe ser una de: {', '.join(VALID_COLLECTIONS)}"
            )
        
        db = get_database()
        collection_ref = db[collection]
        
        # Obtener todos los documentos
        cursor = collection_ref.find({})
        documents = await cursor.to_list(length=None)
        
        # Convertir ObjectId a string para JSON
        for doc in documents:
            if '_id' in doc:
                doc['_id'] = str(doc['_id'])
        
        logger.info(f"📊 {len(documents)} documentos obtenidos de '{collection}'")
        
        return {
            "status": "ok",
            "collection": collection,
            "count": len(documents),
            "data": documents
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error obteniendo datos: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error obteniendo datos: {str(e)}")


@router.get("/search")
async def search_in_collection(
    collection: str = Query(..., description="Nombre de la colección"),
    query: str = Query(..., description="Texto a buscar")
) -> Dict[str, Any]:
    """
    Buscar en una colección por texto (usa índice de texto MongoDB).
    """
    try:
        # Validar colección
        if collection not in VALID_COLLECTIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Colección inválida. Debe ser una de: {', '.join(VALID_COLLECTIONS)}"
            )
        
        if not query or not query.strip():
            raise HTTPException(status_code=400, detail="Query no puede estar vacío")
        
        db = get_database()
        collection_ref = db[collection]
        
        # Buscar con índice de texto
        cursor = collection_ref.find({"$text": {"$search": query}})
        documents = await cursor.to_list(length=None)
        
        # Convertir ObjectId a string
        for doc in documents:
            if '_id' in doc:
                doc['_id'] = str(doc['_id'])
        
        logger.info(f"🔍 Búsqueda '{query}' en '{collection}': {len(documents)} resultados")
        
        return {
            "status": "ok",
            "collection": collection,
            "query": query,
            "count": len(documents),
            "data": documents
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error en búsqueda: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error en búsqueda: {str(e)}")


@router.get("/collections")
async def get_collections_info() -> Dict[str, Any]:
    """
    Obtener información de todas las colecciones.
    """
    try:
        db = get_database()
        
        collections_info = []
        for coll_name in VALID_COLLECTIONS:
            count = await db[coll_name].count_documents({})
            collections_info.append({
                "name": coll_name,
                "count": count
            })
        
        return {
            "status": "ok",
            "collections": collections_info
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo info de colecciones: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
