"""Modelo de Estructura de Producto (BOM)"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional


class EscEstructura(BaseModel):
    """Estructura de producto (Bill of Materials)"""
    model_config = ConfigDict(extra="ignore")

    structure_id: str = Field(description="ID de estructura")
    parent_article_id: str = Field(description="Artículo padre")
    parent_code: str
    component_article_id: str = Field(description="Componente")
    component_code: str
    quantity_per_unit: float = Field(description="Cantidad por unidad")
    unit: str = Field(default="UN")
    scrap_factor: float = Field(default=0, description="Factor de desperdicio %")
    lead_time_offset: int = Field(default=0, description="Offset en días")
    notes: Optional[str] = None