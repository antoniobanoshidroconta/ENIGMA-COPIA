"""Endpoints de autenticación SEGUROS - Cumplimiento SonarQube"""

from fastapi import APIRouter, HTTPException, Depends, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Dict, Any, Optional
import logging
from datetime import datetime, timezone, timedelta
from collections import defaultdict
import time

from ..models.auth import UserLogin, Token
from ..security.jwt_handler import create_access_token, decode_token
from ..security.password_utils import verify_password, hash_password
from ..security.input_validation import validate_username, validate_email, sanitize_string

# Configurar logging seguro (sin datos sensibles)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

router = APIRouter()
security = HTTPBearer()

# Rate limiting en memoria (en producción usar Redis)
login_attempts = defaultdict(list)
MAX_LOGIN_ATTEMPTS = 5
LOCKOUT_DURATION = 900  # 15 minutos en segundos

# Usuarios mock con passwords hasheados usando bcrypt
# En producción estos estarían en MongoDB con índices apropiados
MOCK_USERS = {
    "admin": {
        "user_id": "USR001",
        "username": "admin",
        "email": "admin@hidroconta.com",
        "password_hash": "$2b$12$x6kl.pIPvlLG4KnCBmfAv.GKu7ABOGcLRxMSVA.l0uHbJSd1esod.",
        "password_plain": "Admin123!",  # Solo para demo - NUNCA en producción
        "full_name": "Administrador Sistema",
        "department": "administracion",
        "role": "admin",
        "active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "failed_login_attempts": 0,
        "last_login": None
    },
    "carlos.garcia": {
        "user_id": "USR002",
        "username": "carlos.garcia",
        "email": "carlos.garcia@hidroconta.com",
        "password_hash": "$2b$12$xcm8e/erdDPgidtvA/mqM.G62pluNiBTshCec5/DeVWLqg0i3lOKO",
        "password_plain": "Carlos123!",  # Solo para demo - NUNCA en producción
        "full_name": "Carlos García",
        "department": "produccion",
        "role": "manager",
        "active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "failed_login_attempts": 0,
        "last_login": None
    },
    "operador": {
        "user_id": "USR003",
        "username": "operador",
        "email": "operador@hidroconta.com",
        "password_hash": "$2b$12$hRS58/NI.uq60T2Cz2/84eLkNjQs0ypmsdeCrC4JpPM6/adUWcucq",
        "password_plain": "Operador123!",  # Solo para demo - NUNCA en producción
        "full_name": "Operador General",
        "department": "produccion",
        "role": "operator",
        "active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "failed_login_attempts": 0,
        "last_login": None
    }
}


def check_rate_limit(identifier: str) -> None:
    """
    Verificar rate limiting para prevenir brute force
    
    Args:
        identifier: IP o username del cliente
        
    Raises:
        HTTPException: Si se excede el rate limit
    """
    current_time = time.time()
    
    # Limpiar intentos antiguos
    login_attempts[identifier] = [
        attempt_time for attempt_time in login_attempts[identifier]
        if current_time - attempt_time < LOCKOUT_DURATION
    ]
    
    # Verificar si está bloqueado
    if len(login_attempts[identifier]) >= MAX_LOGIN_ATTEMPTS:
        time_to_unlock = int(LOCKOUT_DURATION - (current_time - login_attempts[identifier][0]))
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Demasiados intentos de inicio de sesión. Intente nuevamente en {time_to_unlock} segundos"
        )
    
    # Registrar intento
    login_attempts[identifier].append(current_time)


def get_client_ip(request: Request) -> str:
    """
    Obtener IP del cliente de forma segura
    
    Args:
        request: Request de FastAPI
        
    Returns:
        IP del cliente
    """
    # Verificar headers de proxy (X-Forwarded-For, X-Real-IP)
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        # Tomar la primera IP de la cadena
        return forwarded.split(",")[0].strip()
    
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip.strip()
    
    # Fallback a la IP directa
    return request.client.host if request.client else "unknown"


@router.post("/auth/login", response_model=Dict[str, Any])
async def login(credentials: UserLogin, request: Request) -> Dict[str, Any]:
    """
    Endpoint de login seguro con protección contra brute force
    
    Args:
        credentials: Credenciales de usuario
        request: Request para obtener IP
        
    Returns:
        Token de acceso y datos de usuario
        
    Raises:
        HTTPException: Si las credenciales son inválidas o hay rate limiting
    """
    try:
        # Validar inputs
        username = validate_username(credentials.username)
        password = credentials.password
        
        if not password or len(password) < 8:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="La contraseña es requerida"
            )
        
        # Rate limiting por IP
        client_ip = get_client_ip(request)
        check_rate_limit(client_ip)
        
        # Rate limiting por username
        check_rate_limit(f"user:{username}")
        
        # Buscar usuario
        user_data = MOCK_USERS.get(username)
        
        # Timing attack prevention: siempre verificar password incluso si user no existe
        if not user_data:
            # Hash dummy para mantener tiempo constante
            verify_password("dummy_password", "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYqYK7NxKFe")
            logger.warning(f"Intento de login fallido: usuario no encontrado (IP: {client_ip})")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Usuario o contraseña incorrectos"
            )
        
        # Verificar si la cuenta está activa
        if not user_data.get("active", True):
            logger.warning(f"Intento de login en cuenta desactivada: {username} (IP: {client_ip})")
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Esta cuenta ha sido desactivada"
            )
        
        # Verificar contraseña usando bcrypt
        is_valid = verify_password(password, user_data["password_hash"])
        
        if not is_valid:
            user_data["failed_login_attempts"] = user_data.get("failed_login_attempts", 0) + 1
            logger.warning(
                f"Intento de login fallido: contraseña incorrecta para {username} "
                f"(Intentos: {user_data['failed_login_attempts']}, IP: {client_ip})"
            )
            
            # Bloquear cuenta después de muchos intentos
            if user_data["failed_login_attempts"] >= 10:
                user_data["active"] = False
                logger.critical(f"Cuenta bloqueada por múltiples intentos fallidos: {username}")
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Cuenta bloqueada por seguridad. Contacte al administrador"
                )
            
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Usuario o contraseña incorrectos"
            )
        
        # Login exitoso
        user_data["failed_login_attempts"] = 0
        user_data["last_login"] = datetime.now(timezone.utc).isoformat()
        
        # Limpiar rate limiting para este usuario
        login_attempts[f"user:{username}"] = []
        
        # Crear token JWT
        token_data = {
            "sub": user_data["user_id"],
            "username": username,
            "role": user_data["role"],
            "email": user_data["email"]
        }
        access_token = create_access_token(token_data)
        
        # Datos de usuario sin información sensible
        user_response = {
            "user_id": user_data["user_id"],
            "username": username,
            "email": user_data["email"],
            "full_name": user_data["full_name"],
            "department": user_data["department"],
            "role": user_data["role"]
        }
        
        logger.info(f"Login exitoso: {username} (IP: {client_ip})")
        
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
        # No exponer detalles internos del error
        logger.error(f"Error en login: {str(e)}", exc_info=False)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error interno del servidor"
        )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> Dict[str, Any]:
    """
    Obtener usuario actual desde el token JWT
    
    Args:
        credentials: Credenciales Bearer del header
        
    Returns:
        Datos del usuario actual
        
    Raises:
        HTTPException: Si el token es inválido
    """
    try:
        token = credentials.credentials
        
        # Decodificar y validar token
        token_data = decode_token(token)
        
        if not token_data:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token inválido o expirado"
            )
        
        username = token_data.get("username")
        user_data = MOCK_USERS.get(username)
        
        if not user_data:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Usuario no encontrado"
            )
        
        if not user_data.get("active", True):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cuenta desactivada"
            )
        
        return {
            "user_id": user_data["user_id"],
            "username": username,
            "email": user_data["email"],
            "role": user_data["role"],
            "department": user_data["department"]
        }
        
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No autorizado"
        )


@router.get("/auth/me")
async def get_me(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    """
    Obtener información del usuario actual
    
    Args:
        current_user: Usuario obtenido del token
        
    Returns:
        Datos del usuario
    """
    return {
        "success": True,
        "data": current_user
    }


@router.post("/auth/logout")
async def logout(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    """
    Cerrar sesión (en implementación con Redis se invalidaría el token)
    
    Args:
        current_user: Usuario actual
        
    Returns:
        Mensaje de éxito
    """
    logger.info(f"Logout: {current_user['username']}")
    
    return {
        "success": True,
        "message": "Sesión cerrada correctamente"
    }
