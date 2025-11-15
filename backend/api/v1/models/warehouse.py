"""Modelo de Almacén (GENWarehouse)"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime


class GENWarehouse(BaseModel):
    """Modelo de Almacén"""
    model_config = ConfigDict(extra="ignore")

    warehouse_id: str = Field(description="Identificador único del almacén")
    warehouse_code: str = Field(description="Código del almacén")
    warehouse_name: str = Field(description="Nombre del almacén")
    location: str = Field(description="Ubicación física")
    capacity: float = Field(description="Capacidad total")
    active: bool = Field(default=True, description="Estado activo/inactivo")
    created_at: Optional[datetime] = Field(default=None, description="Fecha de creación")