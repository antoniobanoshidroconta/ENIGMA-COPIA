"""
Endpoints para sistema de chat (general, por pedido, privado)
Basado en OrderManage-6 adaptado para ENIGMA
"""

from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import logging
import uuid
import json

from ..database import get_database

logger = logging.getLogger(__name__)
router = APIRouter()


# ==================== HELPERS ====================

async def get_user_from_request(request: Request) -> Dict[str, Any]:
    """
    Obtener usuario desde el header o usar usuario por defecto
    """
    try:
        # Intentar obtener desde Authorization header
        auth_header = request.headers.get("Authorization", "")
        if auth_header:
            # Aquí podrías decodificar el JWT si quisieras
            pass
        
        # Por ahora, usar usuario por defecto
        return {
            "id": "USR001",
            "username": "admin",
            "email": "admin@hidroconta.com",
            "name": "Administrador",
            "role": "admin"
        }
    except:
        return {
            "id": "USR001",
            "username": "admin",
            "email": "admin@hidroconta.com",
            "name": "Administrador",
            "role": "admin"
        }


# ==================== MODELS ====================

class ChatMessage(BaseModel):
    """Modelo para mensajes de chat"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    chat_type: str  # "general", "order", "private"
    order_id: Optional[str] = None
    sender_id: str
    sender_name: str
    recipient_id: Optional[str] = None
    message: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ChatReadStatus(BaseModel):
    """Estado de lectura de chats por usuario"""
    user_id: str
    chat_type: str
    order_id: Optional[str] = None
    other_user_id: Optional[str] = None
    last_read_at: datetime


class SendMessageRequest(BaseModel):
    """Request para enviar mensaje"""
    message: str


class MarkReadRequest(BaseModel):
    """Request para marcar como leído"""
    chat_type: str  # "general", "order", "private"
    order_id: Optional[str] = None
    other_user_id: Optional[str] = None


# ==================== ENDPOINTS ====================

@router.post("/chat/general")
async def send_general_message(
    msg_request: SendMessageRequest,
    request: Request
):
    """Enviar mensaje al chat general de pedidos de venta"""
    try:
        db = get_database()
        current_user = await get_user_from_request(request)
        
        chat_message = ChatMessage(
            chat_type="general",
            sender_id=current_user["id"],
            sender_name=current_user.get("name", current_user.get("email", "Usuario")),
            message=msg_request.message
        )
        
        await db.chat_messages.insert_one(chat_message.dict())
        
        return {
            "success": True,
            "message": "Mensaje enviado",
            "data": chat_message.dict()
        }
        
    except Exception as e:
        logger.error(f"Error enviando mensaje general: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chat/general")
async def get_general_messages(
    current_user: dict = Depends(get_current_user)
):
    """Obtener mensajes del chat general"""
    try:
        db = get_database()
        
        messages = await db.chat_messages.find(
            {"chat_type": "general"}
        ).sort("timestamp", 1).to_list(length=None)
        
        # Convertir ObjectId a string
        for msg in messages:
            if "_id" in msg:
                msg["_id"] = str(msg["_id"])
        
        return {
            "success": True,
            "data": messages
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo mensajes generales: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat/order/{order_id}")
async def send_order_message(
    order_id: str,
    request: SendMessageRequest,
    current_user: dict = Depends(get_current_user)
):
    """Enviar mensaje al chat de un pedido específico"""
    try:
        db = get_database()
        
        # Verificar que el pedido existe
        order = await db.sales_orders.find_one({"idSOLine": order_id})
        if not order:
            raise HTTPException(status_code=404, detail="Pedido no encontrado")
        
        chat_message = ChatMessage(
            chat_type="order",
            order_id=order_id,
            sender_id=current_user["id"],
            sender_name=current_user.get("name", current_user.get("email", "Usuario")),
            message=request.message
        )
        
        await db.chat_messages.insert_one(chat_message.dict())
        
        return {
            "success": True,
            "message": "Mensaje enviado al pedido",
            "data": chat_message.dict()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error enviando mensaje a pedido: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chat/order/{order_id}")
async def get_order_messages(
    order_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtener mensajes del chat de un pedido"""
    try:
        db = get_database()
        
        messages = await db.chat_messages.find(
            {"chat_type": "order", "order_id": order_id}
        ).sort("timestamp", 1).to_list(length=None)
        
        # Convertir ObjectId a string
        for msg in messages:
            if "_id" in msg:
                msg["_id"] = str(msg["_id"])
        
        return {
            "success": True,
            "data": messages
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo mensajes de pedido: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat/private/{recipient_id}")
async def send_private_message(
    recipient_id: str,
    request: SendMessageRequest,
    current_user: dict = Depends(get_current_user)
):
    """Enviar mensaje privado a otro usuario"""
    try:
        db = get_database()
        
        # Verificar que el destinatario existe
        recipient = await db.users.find_one({"id": recipient_id})
        if not recipient:
            raise HTTPException(status_code=404, detail="Usuario destinatario no encontrado")
        
        chat_message = ChatMessage(
            chat_type="private",
            sender_id=current_user["id"],
            sender_name=current_user.get("name", current_user.get("email", "Usuario")),
            recipient_id=recipient_id,
            message=request.message
        )
        
        await db.chat_messages.insert_one(chat_message.dict())
        
        return {
            "success": True,
            "message": "Mensaje privado enviado",
            "data": chat_message.dict()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error enviando mensaje privado: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chat/private/{other_user_id}")
async def get_private_messages(
    other_user_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Obtener mensajes privados con otro usuario"""
    try:
        db = get_database()
        
        current_user_id = current_user["id"]
        
        messages = await db.chat_messages.find({
            "chat_type": "private",
            "$or": [
                {"sender_id": current_user_id, "recipient_id": other_user_id},
                {"sender_id": other_user_id, "recipient_id": current_user_id}
            ]
        }).sort("timestamp", 1).to_list(length=None)
        
        # Convertir ObjectId a string
        for msg in messages:
            if "_id" in msg:
                msg["_id"] = str(msg["_id"])
        
        return {
            "success": True,
            "data": messages
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo mensajes privados: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chat/unread-counts")
async def get_unread_counts(
    current_user: dict = Depends(get_current_user)
):
    """Obtener contadores de mensajes no leídos"""
    try:
        db = get_database()
        current_user_id = current_user["id"]
        
        # Obtener estado de lectura del usuario
        read_statuses = await db.chat_read_status.find(
            {"user_id": current_user_id}
        ).to_list(length=None)
        
        # Crear mapa de última lectura
        last_read_map = {}
        for status in read_statuses:
            key = f"{status['chat_type']}"
            if status.get('order_id'):
                key += f"_{status['order_id']}"
            elif status.get('other_user_id'):
                key += f"_{status['other_user_id']}"
            last_read_map[key] = status['last_read_at']
        
        # Contar mensajes generales no leídos
        general_last_read = last_read_map.get("general", datetime.min.replace(tzinfo=timezone.utc))
        general_unread = await db.chat_messages.count_documents({
            "chat_type": "general",
            "timestamp": {"$gt": general_last_read}
        })
        
        # Contar mensajes privados no leídos por usuario
        private_unread = {}
        all_users = await db.users.find(
            {"id": {"$ne": current_user_id}}
        ).to_list(length=None)
        
        for user in all_users:
            user_id = user["id"]
            private_last_read = last_read_map.get(f"private_{user_id}", datetime.min.replace(tzinfo=timezone.utc))
            count = await db.chat_messages.count_documents({
                "chat_type": "private",
                "sender_id": user_id,
                "recipient_id": current_user_id,
                "timestamp": {"$gt": private_last_read}
            })
            if count > 0:
                private_unread[user_id] = count
        
        return {
            "success": True,
            "data": {
                "general": general_unread,
                "private": private_unread
            }
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo contadores no leídos: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat/mark-read")
async def mark_as_read(
    request: MarkReadRequest,
    current_user: dict = Depends(get_current_user)
):
    """Marcar chat como leído"""
    try:
        db = get_database()
        current_user_id = current_user["id"]
        
        # Crear o actualizar estado de lectura
        filter_query = {
            "user_id": current_user_id,
            "chat_type": request.chat_type
        }
        
        if request.order_id:
            filter_query["order_id"] = request.order_id
        
        if request.other_user_id:
            filter_query["other_user_id"] = request.other_user_id
        
        update_data = {
            "$set": {
                "user_id": current_user_id,
                "chat_type": request.chat_type,
                "last_read_at": datetime.now(timezone.utc)
            }
        }
        
        if request.order_id:
            update_data["$set"]["order_id"] = request.order_id
        
        if request.other_user_id:
            update_data["$set"]["other_user_id"] = request.other_user_id
        
        await db.chat_read_status.update_one(
            filter_query,
            update_data,
            upsert=True
        )
        
        return {
            "success": True,
            "message": "Marcado como leído"
        }
        
    except Exception as e:
        logger.error(f"Error marcando como leído: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/users")
async def get_users(
    current_user: dict = Depends(get_current_user)
):
    """Obtener lista de usuarios para chat"""
    try:
        db = get_database()
        
        users = await db.users.find(
            {"id": {"$ne": current_user["id"]}}  # Excluir usuario actual
        ).to_list(length=None)
        
        # Convertir ObjectId y limpiar datos sensibles
        result = []
        for user in users:
            if "_id" in user:
                user["_id"] = str(user["_id"])
            # Remover password
            user.pop("password", None)
            result.append(user)
        
        return {
            "success": True,
            "data": result
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo usuarios: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
