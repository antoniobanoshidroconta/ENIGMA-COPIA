"""Modelos para seguimiento detallado de pedidos - ENIGMA v4.0"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime, date
from enum import Enum


class LineStatus(str, Enum):
    """Estados detallados de línea de pedido"""
    PENDING_CONFIG = "PENDING_CONFIG"           # Pendiente configuración cliente
    PENDING_STOCK = "PENDING_STOCK"             # Falta de stock
    PENDING_MATERIAL = "PENDING_MATERIAL"       # Pendiente material
    ADMIN_HOLD = "ADMIN_HOLD"                   # Bloqueado administración
    TECH_VALIDATION = "TECH_VALIDATION"         # Validación técnica
    IN_PROCESS = "IN_PROCESS"                   # En proceso
    IN_PRODUCTION = "IN_PRODUCTION"             # En producción
    READY_TO_SHIP = "READY_TO_SHIP"             # Listo para enviar
    PARTIAL_SHIPPED = "PARTIAL_SHIPPED"         # Parcialmente enviado
    COMPLETED = "COMPLETED"                     # Completado
    CANCELLED = "CANCELLED"                     # Cancelado


class OrderLineTracking(BaseModel):
    """Seguimiento detallado de línea"""
    model_config = ConfigDict(extra="ignore")

    line_id: str
    order_id: str
    line_number: int
    article_id: str
    article_code: str
    description: str
    
    # Categorías del artículo
    categoria_a1: Optional[str] = None
    categoria_a2: Optional[str] = None
    categoria_a3: Optional[str] = None
    
    # Cantidades
    quantity_ordered: float
    quantity_produced: float = 0
    quantity_shipped: float = 0
    quantity_pending: float
    
    # Estado y gestión
    status: LineStatus
    status_label: str  # Etiqueta en español
    assigned_manager: Optional[str] = None
    manager_name: Optional[str] = None
    manager_department: Optional[str] = None
    
    # Bloqueos y razones
    is_blocked: bool = False
    block_reason: Optional[str] = None
    block_type: Optional[str] = None  # "stock", "config", "admin", "technical"
    resolution_notes: Optional[str] = None
    
    # Stock y disponibilidad
    available_stock: float = 0
    reserved_stock: float = 0
    stock_location: Optional[str] = None
    needs_purchase: bool = False
    
    # Producción
    production_order_id: Optional[str] = None
    production_progress: float = 0
    estimated_production_date: Optional[date] = None
    
    # Fechas
    expected_ship_date: Optional[date] = None
    actual_ship_date: Optional[date] = None
    last_update: datetime
    
    # Configuración
    requires_config: bool = False
    config_completed: bool = False
    config_pending_items: List[str] = []
    
    # Especificaciones técnicas
    technical_specs: Optional[Dict[str, Any]] = None
    has_technical_issues: bool = False
    technical_notes: Optional[str] = None


class OrderShipment(BaseModel):
    """Registro de envío (parcial o completo)"""
    model_config = ConfigDict(extra="ignore")

    shipment_id: str
    order_id: str
    line_id: str
    line_number: int
    article_code: str
    quantity: float
    shipment_date: date
    shipment_type: str  # "partial", "complete"
    tracking_number: Optional[str] = None
    carrier: Optional[str] = None
    warehouse_origin: Optional[str] = None
    delivery_address: Optional[str] = None
    notes: Optional[str] = None
    created_by: str
    created_at: datetime


class OrderStatusHistory(BaseModel):
    """Historial de cambios"""
    model_config = ConfigDict(extra="ignore")

    history_id: str
    order_id: str
    line_id: Optional[str] = None
    line_number: Optional[int] = None
    event_type: str  # "status_change", "assignment", "shipment", "note", "block", "unblock"
    previous_value: Optional[str] = None
    new_value: Optional[str] = None
    changed_by: str
    change_date: datetime
    reason: Optional[str] = None
    notes: Optional[str] = None


class OrderTrackingDetail(BaseModel):
    """Detalle completo del pedido con seguimiento"""
    model_config = ConfigDict(extra="ignore")

    # Info del pedido
    order_id: str
    order_number: str  # Número de pedido visible
    customer_id: str
    customer_name: str
    order_date: date
    delivery_date: date
    confirmed_delivery_date: Optional[date] = None
    priority: str
    tipo_pedido: str = Field(default="dia/dia", description="Tipo de pedido: obra o dia/dia")
    total_amount: float
    
    # Datos del cliente
    nombre_empresa: Optional[str] = None
    
    # Datos del comercial
    comercial_nombre: Optional[str] = None
    comercial_apellido: Optional[str] = None
    
    # Estado general
    overall_status: str
    overall_status_label: str
    completion_percentage: float
    
    # Métricas rápidas
    total_lines: int
    completed_lines: int
    blocked_lines: int
    in_process_lines: int
    
    # Líneas con seguimiento detallado
    lines: List[OrderLineTracking]
    
    # Envíos realizados
    shipments: List[OrderShipment]
    
    # Historial completo
    history: List[OrderStatusHistory]
    
    # Alertas activas
    alerts: List[Dict[str, Any]] = []
    requires_attention: bool = False
    attention_reasons: List[str] = []
    
    # Notas y comunicación
    internal_notes: Optional[str] = None
    customer_notes: Optional[str] = None
    
    # Responsables
    commercial_manager: Optional[str] = None
    production_manager: Optional[str] = None
    
    # Metadata
    created_at: datetime
    updated_at: datetime


class ManagerInfo(BaseModel):
    """Información de gestor/responsable"""
    model_config = ConfigDict(extra="ignore")

    manager_id: str
    manager_name: str
    email: str
    department: str  # "comercial", "produccion", "compras", "logistica", "administracion"
    role: str  # "manager", "supervisor", "coordinator"
    active_orders: int = 0
    active: bool = True


class OrderSummary(BaseModel):
    """Resumen de pedido para listados"""
    model_config = ConfigDict(extra="ignore")

    order_id: str
    order_number: str
    customer_name: str
    order_date: date
    delivery_date: date
    status: str
    status_label: str
    priority: str
    total_lines: int
    completion_percentage: float
    total_amount: float
    has_blocks: bool = False
    requires_attention: bool = False
    days_until_delivery: int = 0