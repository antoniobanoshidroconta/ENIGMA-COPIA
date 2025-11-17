"""Middleware de Security Headers - Cumplimiento SonarQube/OWASP"""

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
from typing import Callable


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Middleware para agregar headers de seguridad HTTP
    Cumple con OWASP y mejores prácticas de seguridad
    """
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """
        Procesar request y agregar headers de seguridad
        
        Args:
            request: Request entrante
            call_next: Siguiente middleware en la cadena
            
        Returns:
            Response con headers de seguridad
        """
        response = await call_next(request)
        
        # Content Security Policy - Prevenir XSS
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: https:; "
            "font-src 'self' data:; "
            "connect-src 'self' https://production-hub-39.preview.emergentagent.com; "
            "frame-ancestors 'none'; "
            "base-uri 'self'; "
            "form-action 'self'"
        )
        
        # X-Content-Type-Options - Prevenir MIME sniffing
        response.headers["X-Content-Type-Options"] = "nosniff"
        
        # X-Frame-Options - Prevenir clickjacking
        response.headers["X-Frame-Options"] = "DENY"
        
        # X-XSS-Protection - Protección XSS legacy browsers
        response.headers["X-XSS-Protection"] = "1; mode=block"
        
        # Strict-Transport-Security - Forzar HTTPS
        # Solo en producción con HTTPS habilitado
        response.headers["Strict-Transport-Security"] = (
            "max-age=31536000; includeSubDomains; preload"
        )
        
        # Referrer-Policy - Controlar información de referrer
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        
        # Permissions-Policy - Controlar features del browser
        response.headers["Permissions-Policy"] = (
            "geolocation=(), "
            "microphone=(), "
            "camera=(), "
            "payment=(), "
            "usb=(), "
            "magnetometer=(), "
            "gyroscope=(), "
            "accelerometer=()"
        )
        
        # Cache-Control - Prevenir cache de datos sensibles
        if request.url.path.startswith("/api/auth") or "/api/admin" in request.url.path:
            response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
            response.headers["Pragma"] = "no-cache"
            response.headers["Expires"] = "0"
        
        # Server header - No exponer versión del servidor
        response.headers["Server"] = "HIDROCONTA"
        
        return response
