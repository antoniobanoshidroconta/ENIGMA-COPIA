"""Modelo de Stock"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime


class STKStock(BaseModel):
    """Stock físico en almacén"""
    model_config = ConfigDict(extra="ignore")

    stock_id: str = Field(description="ID del registro de stock")
    warehouse_id: str = Field(description="ID del almacén")
    article_id: str = Field(description="ID del artículo")
    quantity: float = Field(description="Cantidad física")
    reserved_qty: float = Field(default=0, description="Cantidad reservada")
    available_qty: float = Field(default=0, description="Cantidad disponible")
    last_movement: Optional[datetime] = Field(default=None)
    last_count_date: Optional[datetime] = Field(default=None)