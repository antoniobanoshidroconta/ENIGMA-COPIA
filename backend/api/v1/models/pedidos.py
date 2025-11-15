"""Modelos de Pedidos (Compra y Venta)"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, date


class PediCompraCab(BaseModel):
    """Cabecera de Pedido de Compra"""
    model_config = ConfigDict(extra="ignore")

    order_id: str = Field(description="ID del pedido")
    supplier_id: str = Field(description="ID del proveedor")
    supplier_name: str = Field(description="Nombre del proveedor")
    order_date: date = Field(description="Fecha del pedido")
    expected_date: date = Field(description="Fecha esperada de entrega")
    status: str = Field(description="Estado: PENDING, CONFIRMED, RECEIVED, CANCELLED")
    total_amount: float = Field(default=0)
    notes: Optional[str] = None


class PediCompraLin(BaseModel):
    """Línea de Pedido de Compra"""
    model_config = ConfigDict(extra="ignore")

    line_id: str
    order_id: str = Field(description="ID del pedido padre")
    article_id: str
    article_code: str
    description: str
    quantity: float
    unit_price: float
    line_total: float
    expected_date: date
    received_qty: float = Field(default=0)
    status: str = Field(default="PENDING")


class PediVentaCab(BaseModel):
    """Cabecera de Pedido de Venta"""
    model_config = ConfigDict(extra="ignore")

    order_id: str
    customer_id: str
    customer_name: str
    order_date: date
    delivery_date: date
    status: str = Field(description="PENDING, CONFIRMED, SHIPPED, DELIVERED, CANCELLED")
    total_amount: float = Field(default=0)
    priority: str = Field(default="NORMAL")
    tipo_pedido: str = Field(default="dia/dia", description="Tipo de pedido: obra o dia/dia")
    notes: Optional[str] = None


class FACOrderSL_Custom(BaseModel):
    """Orden de Facturación Personalizada"""
    model_config = ConfigDict(extra="ignore")

    invoice_id: str
    order_id: str
    invoice_date: date
    amount: float
    status: str = Field(default="PENDING")
    payment_terms: Optional[str] = None


class PediVentaLin(BaseModel):
    """Línea de Pedido de Venta"""
    model_config = ConfigDict(extra="ignore")

    line_id: str
    order_id: str
    article_id: str
    article_code: str
    description: str
    quantity: float
    unit_price: float
    line_total: float
    shipped_qty: float = Field(default=0)
    status: str = Field(default="PENDING")