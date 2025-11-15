"""Modelos de autenticación y usuarios"""

from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional, List
from datetime import datetime


class User(BaseModel):
    """Modelo de usuario"""
    model_config = ConfigDict(extra="ignore")

    user_id: str
    username: str
    email: EmailStr
    full_name: str
    department: str  # "produccion", "logistica", "comercial", "compras", "administracion"
    role: str  # "admin", "manager", "operator", "viewer"
    active: bool = True
    created_at: datetime
    last_login: Optional[datetime] = None


class UserCreate(BaseModel):
    """Crear usuario"""
    username: str = Field(min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str
    department: str
    role: str = "operator"


class UserLogin(BaseModel):
    """Login de usuario"""
    username: str
    password: str


class Token(BaseModel):
    """Token de acceso"""
    access_token: str
    token_type: str = "bearer"
    user: User