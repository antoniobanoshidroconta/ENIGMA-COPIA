"""Modelos de Cliente y Comercial"""

from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional
from datetime import datetime


class Cliente(BaseModel):
    """Modelo de Cliente"""
    model_config = ConfigDict(extra="ignore")

    client_id: str = Field(description="ID del cliente")
    client_code: str = Field(description="Código del cliente")
    client_name: str = Field(description="Nombre o Razón Social")
    contact_person: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    postal_code: Optional[str] = None
    country: str = Field(default="España")
    tax_id: Optional[str] = None  # NIF/CIF
    payment_terms: str = Field(default="30 días")  # "30 días", "60 días", "Contado"
    credit_limit: float = Field(default=0)
    current_balance: float = Field(default=0)
    client_type: str = Field(default="STANDARD")  # "VIP", "STANDARD", "OCCASIONAL"
    active: bool = Field(default=True)
    created_at: datetime


class Comercial(BaseModel):
    """Modelo de Comercial/Vendedor"""
    model_config = ConfigDict(extra="ignore")

    comercial_id: str = Field(description="ID del comercial")
    comercial_code: str = Field(description="Código del comercial")
    first_name: str = Field(description="Nombre")
    last_name: str = Field(description="Apellido")
    full_name: str = Field(description="Nombre completo")
    email: EmailStr
    phone: Optional[str] = None
    area: str = Field(description="Área de ventas")  # "Norte", "Sur", "Centro", "Internacional"
    active_clients: int = Field(default=0)
    sales_ytd: float = Field(default=0)  # Ventas año actual
    commission_rate: float = Field(default=2.5)  # % comisión
    active: bool = Field(default=True)
    hired_date: Optional[datetime] = None