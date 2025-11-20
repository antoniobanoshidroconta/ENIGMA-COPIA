"""
Chatbot específico para pedidos de venta
Responde preguntas contextuales sobre pedidos
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
import logging
import os

from ..database import get_database
from .auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()


class SalesChatbotRequest(BaseModel):
    """Request para chatbot de ventas"""
    message: str


@router.post("/sales-chatbot")
async def sales_chatbot_query(
    request: SalesChatbotRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Chatbot inteligente específico para pedidos de venta
    Responde preguntas contextuales sobre el estado de pedidos
    """
    try:
        from emergentintegrations.llm.chat import LlmChat
        from emergentintegrations.llm.models import UserMessage
        
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY no configurado")
        
        db = get_database()
        user_message = request.message.lower()
        
        # Obtener estadísticas
        total_orders = await db.sales_orders.count_documents({})
        completed = await db.sales_orders.count_documents({"status": "COMPLETED"})
        pending = await db.sales_orders.count_documents({"status": "PENDING"})
        
        # Pedidos recientes
        recent_orders = await db.sales_orders.find().sort("orderDate", -1).limit(10).to_list(length=10)
        
        # Buscar pedido específico mencionado
        specific_order = None
        for order in recent_orders:
            order_id = str(order.get("idSOLine", ""))
            cod_order = str(order.get("CodOrder", ""))
            if order_id in user_message or cod_order in user_message:
                specific_order = order
                break
        
        # Construir contexto
        context = f"""
USUARIO ACTUAL: {current_user.get('name', current_user.get('email'))} ({current_user.get('role', 'user')})

ESTADÍSTICAS SISTEMA:
- Total pedidos: {total_orders}
- Completados: {completed}
- Pendientes: {pending}

PEDIDOS RECIENTES:
"""
        
        for i, order in enumerate(recent_orders[:5], 1):
            context += f"{i}. {order.get('CodOrder', 'N/A')} - {order.get('IDArticle', 'N/A')} (Cliente: {order.get('customerName', 'N/A')}, Cantidad: {order.get('Quantity', 0)}, Estado: {order.get('status', 'PENDING')})\n"
        
        if specific_order:
            # Obtener chat del pedido
            chats = await db.chat_messages.find({
                "chat_type": "order",
                "order_id": specific_order.get("idSOLine")
            }).sort("timestamp", -1).limit(5).to_list(length=5)
            
            context += f"\n\nPEDIDO ESPECÍFICO IDENTIFICADO:\n"
            context += f"- ID: {specific_order.get('idSOLine')}\n"
            context += f"- Código: {specific_order.get('CodOrder', 'N/A')}\n"
            context += f"- Cliente: {specific_order.get('customerName', 'N/A')}\n"
            context += f"- Artículo: {specific_order.get('IDArticle', 'N/A')}\n"
            context += f"- Cantidad Total: {specific_order.get('Quantity', 0)}\n"
            context += f"- Entregado: {specific_order.get('deliveredQuantity', 0)}\n"
            context += f"- Pendiente: {float(specific_order.get('Quantity', 0)) - float(specific_order.get('deliveredQuantity', 0))}\n"
            context += f"- Estado: {specific_order.get('status', 'PENDING')}\n"
            
            if chats:
                context += "\nÚltimos mensajes del chat:\n"
                for msg in reversed(chats):
                    context += f"- {msg['sender_name']}: {msg['message']}\n"
        
        # Sistema de mensajes
        system_message = """Eres un asistente IA del ERP ENIGMA especializado en pedidos de venta.

CAPACIDADES:
- Consultar información de pedidos
- Analizar estados y entregas
- Proporcionar estadísticas
- Sugerir acciones

ESTADOS:
- PENDING: Pendiente
- IN_PROGRESS: En proceso
- COMPLETED: Completado
- BLOCKED: Bloqueado
- PARTIAL: Parcialmente entregado

Responde en español, de forma concisa y profesional."""
        
        # Inicializar chat
        llm_chat = LlmChat(
            api_key=api_key,
            session_id=f"sales_{current_user['id']}",
            system_message=system_message
        )
        
        full_prompt = f"{context}\n\nPREGUNTA: {request.message}"
        user_msg = UserMessage(content=full_prompt)
        
        response = llm_chat.send_message(messages=[user_msg], model="gemini-2.0-flash")
        
        return {
            "success": True,
            "response": response,
            "has_specific_order": bool(specific_order)
        }
        
    except Exception as e:
        logger.error(f"Error en sales chatbot: {str(e)}", exc_info=True)
        return {
            "success": True,
            "response": "Disculpa, encontré un error. ¿Puedes reformular tu pregunta?",
            "error": str(e)
        }
