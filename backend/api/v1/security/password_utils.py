"""Utilidades seguras para manejo de contraseñas - Cumplimiento SonarQube"""

import bcrypt
import secrets
import re
from typing import Tuple

# Configuración de seguridad
BCRYPT_ROUNDS = 12  # Costo de hashing (recomendado: 12-14)
MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_LENGTH = 128


def hash_password(password: str) -> str:
    """
    Hash seguro de contraseña usando bcrypt
    
    Args:
        password: Contraseña en texto plano
        
    Returns:
        Hash de la contraseña
        
    Raises:
        ValueError: Si la contraseña no cumple requisitos
    """
    if not password or len(password) < MIN_PASSWORD_LENGTH:
        raise ValueError(f"La contraseña debe tener al menos {MIN_PASSWORD_LENGTH} caracteres")
    
    if len(password) > MAX_PASSWORD_LENGTH:
        raise ValueError(f"La contraseña no puede exceder {MAX_PASSWORD_LENGTH} caracteres")
    
    # Generar salt y hash
    salt = bcrypt.gensalt(rounds=BCRYPT_ROUNDS)
    password_bytes = password.encode('utf-8')
    hashed = bcrypt.hashpw(password_bytes, salt)
    
    return hashed.decode('utf-8')


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verificar contraseña contra hash de forma segura
    
    Args:
        plain_password: Contraseña en texto plano
        hashed_password: Hash almacenado
        
    Returns:
        True si la contraseña coincide, False en caso contrario
    """
    try:
        password_bytes = plain_password.encode('utf-8')
        hashed_bytes = hashed_password.encode('utf-8')
        return bcrypt.checkpw(password_bytes, hashed_bytes)
    except Exception:
        # No exponer detalles del error
        return False


def validate_password_strength(password: str) -> Tuple[bool, str]:
    """
    Validar fortaleza de contraseña según estándares OWASP
    
    Args:
        password: Contraseña a validar
        
    Returns:
        Tupla (es_válida, mensaje_error)
    """
    if len(password) < MIN_PASSWORD_LENGTH:
        return False, f"La contraseña debe tener al menos {MIN_PASSWORD_LENGTH} caracteres"
    
    if len(password) > MAX_PASSWORD_LENGTH:
        return False, f"La contraseña no puede exceder {MAX_PASSWORD_LENGTH} caracteres"
    
    # Al menos una mayúscula
    if not re.search(r'[A-Z]', password):
        return False, "La contraseña debe contener al menos una letra mayúscula"
    
    # Al menos una minúscula
    if not re.search(r'[a-z]', password):
        return False, "La contraseña debe contener al menos una letra minúscula"
    
    # Al menos un número
    if not re.search(r'\d', password):
        return False, "La contraseña debe contener al menos un número"
    
    # Al menos un carácter especial
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        return False, "La contraseña debe contener al menos un carácter especial"
    
    # No permitir contraseñas comunes
    common_passwords = [
        "password", "12345678", "qwerty", "admin123", 
        "password123", "letmein", "welcome"
    ]
    if password.lower() in common_passwords:
        return False, "Esta contraseña es demasiado común"
    
    return True, "Contraseña válida"


def generate_secure_token(length: int = 32) -> str:
    """
    Generar token seguro criptográficamente
    
    Args:
        length: Longitud del token
        
    Returns:
        Token seguro en hexadecimal
    """
    return secrets.token_urlsafe(length)


def generate_secure_password(length: int = 16) -> str:
    """
    Generar contraseña segura aleatoria
    
    Args:
        length: Longitud de la contraseña
        
    Returns:
        Contraseña segura
    """
    if length < MIN_PASSWORD_LENGTH:
        length = MIN_PASSWORD_LENGTH
    
    # Usar secrets para generación criptográficamente segura
    alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()"
    password = ''.join(secrets.choice(alphabet) for _ in range(length))
    
    # Asegurar que cumple requisitos
    is_valid, _ = validate_password_strength(password)
    if not is_valid:
        # Regenerar si no cumple (raro pero posible)
        return generate_secure_password(length)
    
    return password
