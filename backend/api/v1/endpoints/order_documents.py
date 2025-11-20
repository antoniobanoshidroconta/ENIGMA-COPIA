"""
Endpoints para gestión de documentos por pedido
"""

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone
import logging
import uuid
import os
import shutil

from ..database import get_database
from .auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()


# ==================== MODELS ====================

class OrderDocument(BaseModel):
    """Modelo para documentos de pedido"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_id: str
    file_name: str
    file_type: str
    file_size: int
    file_path: str
    uploaded_by: str
    uploaded_by_name: str
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    description: Optional[str] = None


class ActivityLog(BaseModel):
    """Modelo para historial de actividad"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_id: str
    user_id: str
    user_name: str
    action: str  # "created", "updated", "document_uploaded", "chat_message", "status_changed"
    description: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    metadata: Optional[dict] = None


# ==================== ENDPOINTS - DOCUMENTOS ====================

@router.post("/orders/{order_id}/documents")
async def upload_order_document(
    order_id: str,
    file: UploadFile = File(...),
    description: str = "",
    current_user: dict = Depends(get_current_user)
):
    """Subir documento a un pedido"""
    try:
        db = get_database()
        
        # Verificar que el pedido existe
        order = await db.sales_orders.find_one({"idSOLine": order_id})
        if not order:
            raise HTTPException(status_code=404, detail="Pedido no encontrado")
        
        # Crear directorio para documentos si no existe
        upload_dir = f"/app/uploads/orders/{order_id}"
        os.makedirs(upload_dir, exist_ok=True)
        
        # Generar nombre único para el archivo
        file_extension = os.path.splitext(file.filename)[1]
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        file_path = os.path.join(upload_dir, unique_filename)
        
        # Guardar archivo
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Obtener tamaño del archivo
        file_size = os.path.getsize(file_path)
        
        # Crear registro en BD
        document = OrderDocument(
            order_id=order_id,
            file_name=file.filename,
            file_type=file.content_type or "application/octet-stream",
            file_size=file_size,
            file_path=file_path,
            uploaded_by=current_user["id"],
            uploaded_by_name=current_user.get("name", current_user.get("email", "Usuario")),
            description=description
        )
        
        await db.order_documents.insert_one(document.dict())
        
        # Registrar actividad
        activity = ActivityLog(
            order_id=order_id,
            user_id=current_user["id"],
            user_name=current_user.get("name", current_user.get("email", "Usuario")),
            action="document_uploaded",
            description=f"Subió documento: {file.filename}",
            metadata={"file_name": file.filename, "file_size": file_size}
        )
        await db.activity_logs.insert_one(activity.dict())
        
        return {
            "success": True,
            "message": "Documento subido correctamente",
            "data": document.dict()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error subiendo documento: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/orders/{order_id}/documents")
async def get_order_documents(
    order_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtener documentos de un pedido"""
    try:
        db = get_database()
        
        documents = await db.order_documents.find(
            {"order_id": order_id}
        ).sort("uploaded_at", -1).to_list(length=None)
        
        # Convertir ObjectId a string
        for doc in documents:
            if "_id" in doc:
                doc["_id"] = str(doc["_id"])
        
        return {
            "success": True,
            "data": documents
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo documentos: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/orders/{order_id}/documents/{document_id}")
async def delete_order_document(
    order_id: str,
    document_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Eliminar documento de un pedido"""
    try:
        db = get_database()
        
        # Buscar documento
        document = await db.order_documents.find_one({"id": document_id, "order_id": order_id})
        if not document:
            raise HTTPException(status_code=404, detail="Documento no encontrado")
        
        # Eliminar archivo físico
        if os.path.exists(document["file_path"]):
            os.remove(document["file_path"])
        
        # Eliminar registro de BD
        await db.order_documents.delete_one({"id": document_id})
        
        # Registrar actividad
        activity = ActivityLog(
            order_id=order_id,
            user_id=current_user["id"],
            user_name=current_user.get("name", current_user.get("email", "Usuario")),
            action="document_deleted",
            description=f"Eliminó documento: {document['file_name']}"
        )
        await db.activity_logs.insert_one(activity.dict())
        
        return {
            "success": True,
            "message": "Documento eliminado correctamente"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error eliminando documento: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== ENDPOINTS - ACTIVIDAD ====================

@router.get("/orders/{order_id}/activity")
async def get_order_activity(
    order_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtener historial de actividad de un pedido"""
    try:
        db = get_database()
        
        activities = await db.activity_logs.find(
            {"order_id": order_id}
        ).sort("timestamp", -1).to_list(length=None)
        
        # Convertir ObjectId a string
        for activity in activities:
            if "_id" in activity:
                activity["_id"] = str(activity["_id"])
        
        return {
            "success": True,
            "data": activities
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo actividad: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/orders/{order_id}/activity")
async def log_order_activity(
    order_id: str,
    action: str,
    description: str,
    current_user: dict = Depends(get_current_user)
):
    """Registrar actividad manual en un pedido"""
    try:
        db = get_database()
        
        activity = ActivityLog(
            order_id=order_id,
            user_id=current_user["id"],
            user_name=current_user.get("name", current_user.get("email", "Usuario")),
            action=action,
            description=description
        )
        
        await db.activity_logs.insert_one(activity.dict())
        
        return {
            "success": True,
            "message": "Actividad registrada",
            "data": activity.dict()
        }
        
    except Exception as e:
        logger.error(f"Error registrando actividad: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
