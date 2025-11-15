"""Modelos de notificaciones y eventos"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


class NotificationType(str, Enum):
    """Tipos de notificaciones"""
    INFO = "INFO"
    WARNING = "WARNING"
    ERROR = "ERROR"
    SUCCESS = "SUCCESS"
    STOCK_LOW = "STOCK_LOW"
    ORDER_BLOCKED = "ORDER_BLOCKED"
    ORDER_COMPLETED = "ORDER_COMPLETED"
    DELIVERY_DELAYED = "DELIVERY_DELAYED"
    PRODUCTION_ISSUE = "PRODUCTION_ISSUE"


class Notification(BaseModel):
    """Notificación del sistema"""
    model_config = ConfigDict(extra="ignore")

    notification_id: str
    type: NotificationType
    title: str
    message: str
    related_entity: Optional[str] = None  # order_id, article_id, etc
    entity_type: Optional[str] = None  # "order", "article", "stock"
    priority: str = "normal"  # "low", "normal", "high", "critical"
    read: bool = False
    created_at: datetime
    user_id: Optional[str] = None  # Para notificaciones dirigidas
    action_url: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None


class Comment(BaseModel):
    """Comentario en pedido o línea"""
    model_config = ConfigDict(extra="ignore")

    comment_id: str
    order_id: str
    line_id: Optional[str] = None
    user_id: str
    user_name: str
    comment_text: str
    mentions: List[str] = []  # IDs de usuarios mencionados
    created_at: datetime
    updated_at: Optional[datetime] = None
    is_internal: bool = False  # Visible solo internamente


class Attachment(BaseModel):
    """Adjunto de documento"""
    model_config = ConfigDict(extra="ignore")

    attachment_id: str
    order_id: str
    line_id: Optional[str] = None
    file_name: str
    file_type: str
    file_size: int
    file_url: str  # URL del archivo (simulado)
    uploaded_by: str
    uploaded_by_name: str
    uploaded_at: datetime
    description: Optional[str] = None


class WebhookEvent(BaseModel):
    """Evento para webhook"""
    model_config = ConfigDict(extra="ignore")

    event_id: str
    event_type: str  # "order.created", "order.updated", "stock.low", etc
    entity_id: str
    entity_type: str
    data: Dict[str, Any]
    timestamp: datetime
    triggered_by: Optional[str] = None


class SavedFilter(BaseModel):
    """Filtro guardado por usuario"""
    model_config = ConfigDict(extra="ignore")

    filter_id: str
    user_id: str
    filter_name: str
    module: str  # "orders", "articles", "stock"
    filter_config: Dict[str, Any]
    is_default: bool = False
    created_at: datetime