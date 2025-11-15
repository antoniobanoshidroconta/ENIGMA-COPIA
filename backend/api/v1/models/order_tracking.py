"""Modelos extendidos para seguimiento detallado de pedidos"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, date
from enum import Enum


class LineStatus(str, Enum):
    """Estados posibles de una línea de pedido"""
    PENDING_CONFIG = "PENDING_CONFIG"  # Pendiente de configuración
    PENDING_STOCK = "PENDING_STOCK"    # Parado por falta de stock
    ADMIN_HOLD = "ADMIN_HOLD"          # Parado por administración
    IN_PROCESS = "IN_PROCESS"          # En proceso
    PARTIAL_SHIPPED = "PARTIAL_SHIPPED" # Parcialmente enviado
    COMPLETED = "COMPLETED"            # Completado
    CANCELLED = "CANCELLED"            # Cancelado


class OrderLineTracking(BaseModel):
    """Seguimiento detallado de línea de pedido"""
    model_config = ConfigDict(extra="ignore")

    line_id: str
    order_id: str
    article_id: str
    article_code: str
    description: str
    
    # Cantidades
    quantity_ordered: float
    quantity_shipped: float = 0
    quantity_pending: float
    
    # Estado y gestión
    status: LineStatus
    assigned_manager: Optional[str] = None
    manager_name: Optional[str] = None
    
    # Razones y notas
    block_reason: Optional[str] = None
    notes: Optional[str] = None
    
    # Stock disponible
    available_stock: float = 0
    stock_location: Optional[str] = None
    
    # Fechas
    expected_ship_date: Optional[date] = None
    last_update: Optional[datetime] = None
    
    # Configuración
    requires_config: bool = False
    config_completed: bool = False
    config_data: Optional[dict] = None


class OrderShipment(BaseModel):
    """Registro de envío parcial"""
    model_config = ConfigDict(extra="ignore")

    shipment_id: str
    line_id: str
    quantity: float
    shipment_date: date
    tracking_number: Optional[str] = None
    carrier: Optional[str] = None
    notes: Optional[str] = None


class OrderStatusHistory(BaseModel):
    """Historial de cambios de estado"""
    model_config = ConfigDict(extra="ignore")

    history_id: str
    order_id: str
    line_id: Optional[str] = None
    previous_status: str
    new_status: str
    changed_by: str
    change_date: datetime
    reason: Optional[str] = None
    notes: Optional[str] = None


class OrderTrackingDetail(BaseModel):
    """Detalle completo de seguimiento de pedido"""
    model_config = ConfigDict(extra="ignore")

    # Información del pedido
    order_id: str
    customer_id: str
    customer_name: str
    order_date: date
    delivery_date: date
    priority: str
    total_amount: float
    
    # Estado general
    overall_status: str
    completion_percentage: float
    
    # Líneas con seguimiento
    lines: List[OrderLineTracking]
    
    # Envíos realizados
    shipments: List[OrderShipment]
    
    # Historial
    history: List[OrderStatusHistory]
    
    # Alertas
    alerts: List[str] = []
    requires_attention: bool = False


class ManagerInfo(BaseModel):
    """Información de gestor"""
    model_config = ConfigDict(extra="ignore")

    manager_id: str
    manager_name: str
    email: str
    department: str
    active_orders: int = 0