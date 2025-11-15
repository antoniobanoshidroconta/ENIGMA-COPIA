"""
ENIGMA v4.0 - Server Entry Point
Importa la aplicación desde main.py para mantener compatibilidad con supervisor
"""

from main import app

__all__ = ["app"]