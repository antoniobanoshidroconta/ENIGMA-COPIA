"""Validación y sanitización de inputs - Cumplimiento SonarQube"""

import re
import html
from typing import Any, Optional
from fastapi import HTTPException, status


def sanitize_string(input_str: str, max_length: int = 255) -> str:
    """
    Sanitizar string para prevenir XSS y otras inyecciones
    
    Args:
        input_str: String a sanitizar
        max_length: Longitud máxima permitida
        
    Returns:
        String sanitizado
        
    Raises:
        HTTPException: Si el input es inválido
    """
    if not input_str:
        return ""
    
    # Limitar longitud
    if len(input_str) > max_length:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El texto no puede exceder {max_length} caracteres"
        )
    
    # Escape HTML para prevenir XSS
    sanitized = html.escape(input_str)
    
    # Eliminar caracteres de control peligrosos
    sanitized = re.sub(r'[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]', '', sanitized)
    
    return sanitized.strip()


def validate_email(email: str) -> str:
    """
    Validar formato de email
    
    Args:
        email: Email a validar
        
    Returns:
        Email validado en lowercase
        
    Raises:
        HTTPException: Si el email es inválido
    """
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El email es requerido"
        )
    
    # Patrón de validación de email (RFC 5322 simplificado)
    email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    
    email = email.lower().strip()
    
    if not re.match(email_pattern, email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Formato de email inválido"
        )
    
    if len(email) > 254:  # RFC 5321
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El email es demasiado largo"
        )
    
    return email


def validate_username(username: str) -> str:
    """
    Validar nombre de usuario
    
    Args:
        username: Username a validar
        
    Returns:
        Username validado
        
    Raises:
        HTTPException: Si el username es inválido
    """
    if not username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El nombre de usuario es requerido"
        )
    
    username = username.strip()
    
    # Solo alfanuméricos, guiones y puntos
    if not re.match(r'^[a-zA-Z0-9._-]+$', username):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El nombre de usuario solo puede contener letras, números, puntos, guiones"
        )
    
    if len(username) < 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El nombre de usuario debe tener al menos 3 caracteres"
        )
    
    if len(username) > 50:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El nombre de usuario no puede exceder 50 caracteres"
        )
    
    return username.lower()


def validate_order_id(order_id: str) -> str:
    """
    Validar ID de pedido
    
    Args:
        order_id: ID a validar
        
    Returns:
        ID validado
        
    Raises:
        HTTPException: Si el ID es inválido
    """
    if not order_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El ID de pedido es requerido"
        )
    
    order_id = order_id.strip().upper()
    
    # Formato esperado: PV seguido de 5 dígitos
    if not re.match(r'^PV\d{5}$', order_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Formato de ID de pedido inválido"
        )
    
    return order_id


def validate_pagination_params(page: int = 1, page_size: int = 50) -> tuple[int, int]:
    """
    Validar parámetros de paginación
    
    Args:
        page: Número de página
        page_size: Tamaño de página
        
    Returns:
        Tupla (page, page_size) validada
        
    Raises:
        HTTPException: Si los parámetros son inválidos
    """
    if page < 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El número de página debe ser mayor a 0"
        )
    
    if page_size < 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El tamaño de página debe ser mayor a 0"
        )
    
    if page_size > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El tamaño de página no puede exceder 100"
        )
    
    return page, page_size


def sanitize_search_query(query: str) -> str:
    """
    Sanitizar query de búsqueda para prevenir inyecciones
    
    Args:
        query: Query a sanitizar
        
    Returns:
        Query sanitizado
        
    Raises:
        HTTPException: Si el query es inválido
    """
    if not query:
        return ""
    
    query = query.strip()
    
    if len(query) > 200:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La búsqueda no puede exceder 200 caracteres"
        )
    
    # Escape caracteres especiales de MongoDB
    dangerous_chars = ['$', '{', '}', '[', ']']
    for char in dangerous_chars:
        query = query.replace(char, '')
    
    # Escape HTML
    query = html.escape(query)
    
    return query


def validate_role(role: str) -> str:
    """
    Validar rol de usuario
    
    Args:
        role: Rol a validar
        
    Returns:
        Rol validado
        
    Raises:
        HTTPException: Si el rol es inválido
    """
    valid_roles = ["ADMIN", "MANAGER", "OPERATOR", "COMMERCIAL"]
    
    role = role.upper().strip()
    
    if role not in valid_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Rol inválido. Debe ser uno de: {', '.join(valid_roles)}"
        )
    
    return role


def validate_numeric_range(
    value: Any,
    min_value: Optional[float] = None,
    max_value: Optional[float] = None,
    field_name: str = "valor"
) -> float:
    """
    Validar que un valor numérico esté en un rango válido
    
    Args:
        value: Valor a validar
        min_value: Valor mínimo permitido
        max_value: Valor máximo permitido
        field_name: Nombre del campo para mensajes de error
        
    Returns:
        Valor validado
        
    Raises:
        HTTPException: Si el valor es inválido
    """
    try:
        numeric_value = float(value)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El {field_name} debe ser un número válido"
        )
    
    if min_value is not None and numeric_value < min_value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El {field_name} no puede ser menor a {min_value}"
        )
    
    if max_value is not None and numeric_value > max_value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El {field_name} no puede ser mayor a {max_value}"
        )
    
    return numeric_value
