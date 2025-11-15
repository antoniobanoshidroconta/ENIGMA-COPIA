"""Modelos de Órdenes de Fabricación"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import date


class OrdFabCab(BaseModel):
    """Orden de Fabricación - Cabecera"""
    model_config = ConfigDict(extra="ignore")

    fab_order_id: str = Field(description="ID de orden de fabricación")
    article_id: str = Field(description="Artículo a fabricar")
    article_code: str
    description: str
    quantity: float = Field(description="Cantidad a fabricar")
    start_date: date
    end_date: date
    status: str = Field(description="PLANNED, IN_PROGRESS, COMPLETED, CANCELLED")
    progress: float = Field(default=0, description="Porcentaje de avance")
    warehouse_id: Optional[str] = None


class MFOrdPedi(BaseModel):
    """Manufacturing Order Pedido - Relación con pedidos"""
    model_config = ConfigDict(extra="ignore")

    relation_id: str
    fab_order_id: str = Field(description="ID de orden de fabricación")
    sales_order_id: str = Field(description="ID del pedido de venta")
    quantity: float
    priority: str = Field(default="NORMAL")