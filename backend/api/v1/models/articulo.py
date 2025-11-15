"""Modelos de Artículos"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime


class Articulo(BaseModel):
    """Modelo de Artículo"""
    model_config = ConfigDict(extra="ignore")

    article_id: str = Field(description="ID del artículo")
    article_code: str = Field(description="Código del artículo")
    description: str = Field(description="Descripción del artículo")
    family: str = Field(description="Familia del artículo")
    category: str = Field(description="Categoría ABC")
    
    # Categorías jerárquicas
    id_attribute1: Optional[str] = Field(default=None, description="ID de categoría A1")
    id_attribute2: Optional[str] = Field(default=None, description="ID de categoría A2")
    id_attribute3: Optional[str] = Field(default=None, description="ID de categoría A3")
    categoria_a1: Optional[str] = Field(default=None, description="Nombre categoría A1")
    categoria_a2: Optional[str] = Field(default=None, description="Nombre categoría A2")
    categoria_a3: Optional[str] = Field(default=None, description="Nombre categoría A3")
    
    unit_price: float = Field(description="Precio unitario")
    lead_time: int = Field(description="Tiempo de entrega en días")
    safety_stock: float = Field(default=0, description="Stock de seguridad")
    reorder_point: float = Field(default=0, description="Punto de reorden")
    active: bool = Field(default=True)


class ArticleDetail(BaseModel):
    """Detalles extendidos del artículo"""
    model_config = ConfigDict(extra="ignore")

    article_id: str
    supplier_id: Optional[str] = None
    supplier_name: Optional[str] = None
    minimum_order_qty: float = Field(default=1)
    package_size: float = Field(default=1)
    weight: Optional[float] = None
    dimensions: Optional[str] = None
    notes: Optional[str] = None