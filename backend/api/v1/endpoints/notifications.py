"""Endpoints de notificaciones y eventos"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any, List
import logging
from datetime import datetime, timezone, timedelta
import uuid
from ..models.notifications import (
    Notification,
    NotificationType,
    Comment,
    Attachment
)

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache de notificaciones (en producción sería Redis)
_notifications_cache = []


def generate_sample_notifications():
    """Generar notificaciones de ejemplo"""
    global _notifications_cache
    
    if len(_notifications_cache) > 0:
        return _notifications_cache
    
    notifications = [
        {
            "notification_id": str(uuid.uuid4()),
            "type": NotificationType.STOCK_LOW,
            "title": "Stock Bajo",
            "message": "El artículo PRD-0024 está por debajo del punto de reorden",
            "related_entity": "ART0024",
            "entity_type": "article",
            "priority": "high",
            "read": False,
            "created_at": (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat(),
            "action_url": "/articles/ART0024",
            "metadata": {"current_stock": 15, "reorder_point": 50}
        },
        {
            "notification_id": str(uuid.uuid4()),
            "type": NotificationType.ORDER_BLOCKED,
            "title": "Pedido Bloqueado",
            "message": "El pedido PV00028 tiene 2 líneas bloqueadas por falta de stock",
            "related_entity": "PV00028",
            "entity_type": "order",
            "priority": "critical",
            "read": False,
            "created_at": (datetime.now(timezone.utc) - timedelta(hours=5)).isoformat(),
            "action_url": "/order-tracking/PV00028",
            "metadata": {"blocked_lines": 2}
        },
        {
            "notification_id": str(uuid.uuid4()),
            "type": NotificationType.DELIVERY_DELAYED,
            "title": "Retraso en Entrega",
            "message": "El pedido PV00015 está atrasado 3 días respecto a la fecha comprometida",
            "related_entity": "PV00015",
            "entity_type": "order",
            "priority": "high",
            "read": False,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat(),
            "action_url": "/order-tracking/PV00015",
            "metadata": {"days_delayed": 3}
        },
        {
            "notification_id": str(uuid.uuid4()),
            "type": NotificationType.PRODUCTION_ISSUE,
            "title": "Problema en Producción",
            "message": "La orden de fabricación OF15234 tiene un retraso del 25%",
            "related_entity": "OF15234",
            "entity_type": "manufacturing",
            "priority": "normal",
            "read": True,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat(),
            "action_url": "/planner",
            "metadata": {"delay_percentage": 25}
        },
        {
            "notification_id": str(uuid.uuid4()),
            "type": NotificationType.SUCCESS,
            "title": "Pedido Completado",
            "message": "El pedido PV00033 ha sido completado y enviado al cliente",
            "related_entity": "PV00033",
            "entity_type": "order",
            "priority": "low",
            "read": True,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=3)).isoformat(),
            "action_url": "/order-tracking/PV00033",
            "metadata": {}
        }
    ]
    
    _notifications_cache = notifications
    return notifications


@router.get("/notifications")
async def get_notifications(
    unread_only: bool = Query(False),
    limit: int = Query(20, ge=1, le=100)
) -> Dict[str, Any]:
    """
    Obtener notificaciones del usuario
    """
    try:
        notifications = generate_sample_notifications()
        
        if unread_only:
            notifications = [n for n in notifications if not n["read"]]
        
        notifications = sorted(notifications, key=lambda x: x["created_at"], reverse=True)
        notifications = notifications[:limit]
        
        unread_count = sum(1 for n in generate_sample_notifications() if not n["read"])
        
        return {
            "success": True,
            "data": {
                "notifications": notifications,
                "unread_count": unread_count,
                "total": len(generate_sample_notifications())
            }
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo notificaciones: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/notifications/{notification_id}/mark-read")
async def mark_notification_read(notification_id: str) -> Dict[str, Any]:
    """
    Marcar notificación como leída
    """
    try:
        notifications = generate_sample_notifications()
        notification = next((n for n in notifications if n["notification_id"] == notification_id), None)
        
        if not notification:
            raise HTTPException(status_code=404, detail="Notificación no encontrada")
        
        notification["read"] = True
        
        return {
            "success": True,
            "message": "Notificación marcada como leída"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error marcando notificación: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/notifications/mark-all-read")
async def mark_all_notifications_read() -> Dict[str, Any]:
    """
    Marcar todas las notificaciones como leídas
    """
    try:
        notifications = generate_sample_notifications()
        
        for notification in notifications:
            notification["read"] = True
        
        return {
            "success": True,
            "message": "Todas las notificaciones marcadas como leídas"
        }
        
    except Exception as e:
        logger.error(f"Error marcando notificaciones: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/comments/{order_id}")
async def get_order_comments(order_id: str) -> Dict[str, Any]:
    """
    Obtener comentarios de un pedido
    """
    try:
        # Comentarios de ejemplo
        comments = [
            {
                "comment_id": str(uuid.uuid4()),
                "order_id": order_id,
                "line_id": None,
                "user_id": "USR001",
                "user_name": "Carlos García",
                "comment_text": "Cliente solicita priorizar este pedido por evento especial",
                "mentions": [],
                "created_at": (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat(),
                "is_internal": False
            },
            {
                "comment_id": str(uuid.uuid4()),
                "order_id": order_id,
                "line_id": "PVL000001",
                "user_id": "USR002",
                "user_name": "Ana Martínez",
                "comment_text": "Material recibido, iniciando producción mañana",
                "mentions": ["USR001"],
                "created_at": (datetime.now(timezone.utc) - timedelta(hours=12)).isoformat(),
                "is_internal": True
            }
        ]
        
        return {
            "success": True,
            "data": {
                "comments": comments,
                "total": len(comments)
            }
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo comentarios: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/comments/{order_id}")
async def add_comment(
    order_id: str,
    comment_text: str,
    line_id: str = None,
    is_internal: bool = False
) -> Dict[str, Any]:
    """
    Agregar comentario a un pedido
    """
    try:
        comment = {
            "comment_id": str(uuid.uuid4()),
            "order_id": order_id,
            "line_id": line_id,
            "user_id": "USR001",
            "user_name": "Usuario Actual",
            "comment_text": comment_text,
            "mentions": [],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "is_internal": is_internal
        }
        
        return {
            "success": True,
            "message": "Comentario agregado",
            "data": comment
        }
        
    except Exception as e:
        logger.error(f"Error agregando comentario: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/attachments/{order_id}")
async def get_order_attachments(order_id: str) -> Dict[str, Any]:
    """
    Obtener adjuntos de un pedido
    """
    try:
        attachments = [
            {
                "attachment_id": str(uuid.uuid4()),
                "order_id": order_id,
                "line_id": None,
                "file_name": "especificaciones_tecnicas.pdf",
                "file_type": "application/pdf",
                "file_size": 245760,
                "file_url": "/files/spec_tech_001.pdf",
                "uploaded_by": "USR001",
                "uploaded_by_name": "Carlos García",
                "uploaded_at": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat(),
                "description": "Especificaciones técnicas del cliente"
            },
            {
                "attachment_id": str(uuid.uuid4()),
                "order_id": order_id,
                "line_id": None,
                "file_name": "plano_producto.dwg",
                "file_type": "application/acad",
                "file_size": 512000,
                "file_url": "/files/plano_001.dwg",
                "uploaded_by": "USR003",
                "uploaded_by_name": "Luis Fernández",
                "uploaded_at": (datetime.now(timezone.utc) - timedelta(days=3)).isoformat(),
                "description": "Plano CAD actualizado"
            }
        ]
        
        return {
            "success": True,
            "data": {
                "attachments": attachments,
                "total": len(attachments)
            }
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo adjuntos: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))