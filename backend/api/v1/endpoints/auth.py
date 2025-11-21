"""Endpoints de autenticación"""

from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Dict, Any
import logging
from datetime import datetime, timezone, timedelta
import hashlib
import secrets
from ..models.auth import User, UserCreate, UserLogin, Token
from ..security.jwt_handler import create_access_token, decode_token, TokenData

logger = logging.getLogger(__name__)
router = APIRouter()
security = HTTPBearer()

# Usuarios de prueba (en producción estarían en MongoDB)
MOCK_USERS = {
    "admin": {
        "user_id": "USR001",
        "username": "admin",
        "email": "admin@hidroconta.com",
        "password_hash": hashlib.sha256("admin123".encode()).hexdigest(),
        "full_name": "Administrador Sistema",
        "department": "administracion",
        "role": "admin",
        "active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    },
    "carlos.garcia": {
        "user_id": "USR002",
        "username": "carlos.garcia",
        "email": "carlos.garcia@hidroconta.com",
        "password_hash": hashlib.sha256("carlos123".encode()).hexdigest(),
        "full_name": "Carlos García",
        "department": "produccion",
        "role": "manager",
        "active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    },
    "ana.martinez": {
        "user_id": "USR003",
        "username": "ana.martinez",
        "email": "ana.martinez@hidroconta.com",
        "password_hash": hashlib.sha256("ana123".encode()).hexdigest(),
        "full_name": "Ana Martínez",
        "department": "logistica",
        "role": "manager",
        "active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    },
    "luis.fernandez": {
        "user_id": "USR004",
        "username": "luis.fernandez",
        "email": "luis.fernandez@hidroconta.com",
        "password_hash": hashlib.sha256("luis123".encode()).hexdigest(),
        "full_name": "Luis Fernández",
        "department": "comercial",
        "role": "manager",
        "active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    },
    "operador": {
        "user_id": "USR005",
        "username": "operador",
        "email": "operador@hidroconta.com",
        "password_hash": hashlib.sha256("operador123".encode()).hexdigest(),
        "full_name": "Operador General",
        "department": "produccion",
        "role": "operator",
        "active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
}


@router.post("/auth/login")
async def login(credentials: UserLogin) -> Dict[str, Any]:
    """
    Iniciar sesión
    """
    try:
        user_data = MOCK_USERS.get(credentials.username)
        
        if not user_data:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Usuario o contraseña incorrectos"
            )
        
        # Verificar contraseña
        password_hash = hashlib.sha256(credentials.password.encode()).hexdigest()
        if password_hash != user_data["password_hash"]:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Usuario o contraseña incorrectos"
            )
        
        if not user_data["active"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Usuario inactivo"
            )
        
        # Crear token JWT
        token_data = {
            "sub": user_data["username"],
            "user_id": user_data["user_id"],
            "roles": [user_data["role"]]
        }
        access_token = create_access_token(token_data)
        
        # Actualizar último login
        user_data["last_login"] = datetime.now(timezone.utc).isoformat()
        
        # Construir respuesta
        user_response = {
            "user_id": user_data["user_id"],
            "username": user_data["username"],
            "email": user_data["email"],
            "full_name": user_data["full_name"],
            "department": user_data["department"],
            "role": user_data["role"],
            "active": user_data["active"],
            "created_at": user_data["created_at"],
            "last_login": user_data["last_login"]
        }
        
        return {
            "success": True,
            "data": {
                "access_token": access_token,
                "token_type": "bearer",
                "user": user_response
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error en login: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# Función de dependencia para obtener el usuario actual
async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> Dict[str, Any]:
    """
    Función de dependencia para validar token y obtener usuario
    """
    try:
        token = credentials.credentials
        token_data = decode_token(token)
        
        user_data = MOCK_USERS.get(token_data.username)
        if not user_data:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Usuario no encontrado"
            )
        
        # Retornar directamente el dict del usuario (para usar con Depends)
        return {
            "id": user_data["user_id"],
            "user_id": user_data["user_id"],
            "username": user_data["username"],
            "email": user_data["email"],
            "name": user_data["full_name"],
            "full_name": user_data["full_name"],
            "department": user_data["department"],
            "role": user_data["role"],
            "active": user_data["active"],
            "created_at": user_data["created_at"],
            "last_login": user_data.get("last_login")
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error validando token: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido"
        )


@router.get("/auth/me")
async def get_me(
    user: dict = Depends(get_current_user)
) -> Dict[str, Any]:
    """
    Obtener información del usuario actual (endpoint)
    """
    return user


@router.get("/auth/users")
async def get_all_users() -> Dict[str, Any]:
    """
    Listar todos los usuarios (solo admin)
    """
    try:
        users = []
        for user_data in MOCK_USERS.values():
            users.append({
                "user_id": user_data["user_id"],
                "username": user_data["username"],
                "email": user_data["email"],
                "full_name": user_data["full_name"],
                "department": user_data["department"],
                "role": user_data["role"],
                "active": user_data["active"]
            })
        
        return {
            "success": True,
            "data": {
                "users": users,
                "total": len(users)
            }
        }
        
    except Exception as e:
        logger.error(f"Error listando usuarios: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))