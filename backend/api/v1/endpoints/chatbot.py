"""Chatbot Endpoint con Gemini 2.0 Flash"""

from fastapi import APIRouter, HTTPException, Body
from typing import Dict, Any
import logging
import os
from emergentintegrations.llm.chat import LlmChat, UserMessage

logger = logging.getLogger(__name__)
router = APIRouter()

# Configuración de Gemini
API_KEY = os.getenv("EMERGENT_LLM_KEY")


@router.post("/chatbot/query")
async def chatbot_query(
    message: str = Body(..., embed=True),
    session_id: str = Body("default-session", embed=True)
) -> Dict[str, Any]:
    """
    Consultar al chatbot ENIGMA con Gemini 2.0 Flash
    """
    try:
        if not API_KEY:
            raise HTTPException(status_code=500, detail="API Key no configurada")

        # Inicializar chat con Gemini
        chat = LlmChat(
            api_key=API_KEY,
            session_id=session_id,
            system_message="""Eres ENIGMA AI, un asistente experto en planificación de producción y gestión de inventario.

Tu conocimiento incluye:
- Análisis ABC de inventario
- Cálculo de stock de seguridad
- Planificación de órdenes de fabricación
- Gestión de proveedores
- Optimización de almacenes
- KPIs de producción y logística

Responde de manera concisa, profesional y en español. Si el usuario pregunta sobre datos específicos, 
indica que puede consultar el sistema para obtener información actualizada."""
        ).with_model("gemini", "gemini-2.0-flash")

        # Crear mensaje del usuario
        user_message = UserMessage(text=message)

        # Enviar mensaje y obtener respuesta
        response = await chat.send_message(user_message)

        return {
            "success": True,
            "data": {
                "session_id": session_id,
                "user_message": message,
                "assistant_response": response,
                "model": "gemini-2.0-flash"
            }
        }

    except Exception as e:
        logger.error(f"Error en chatbot: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error en chatbot: {str(e)}")