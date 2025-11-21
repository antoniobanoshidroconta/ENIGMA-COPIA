from fastapi import Depends
from ..auth import get_current_user
"""
Endpoint para generar resúmenes de IA por línea de pedido
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
import logging
import os

from ..database import get_database


logger = logging.getLogger(__name__)
router = APIRouter()


class OrderLineSummaryRequest(BaseModel):
    """Request para generar resumen de línea"""
    order_id: str


@router.post("/orders/{order_id}/ai-summary")
async def generate_order_line_summary(
    order_id: str,
    request: Request
):
    """
    Generar resumen de IA para una línea de pedido
    Analiza: estado, historial, chat, documentos
    """
    try:
        from emergentintegrations.llm.chat import LlmChat
        from emergentintegrations.llm.models import UserMessage
        
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY no configurado")
        
        db = get_database()
        
        # Obtener datos del pedido
        order = await db.sales_orders.find_one({"idSOLine": order_id})
        if not order:
            # Intentar con CodOrder
            order = await db.sales_orders.find_one({"CodOrder": order_id})
        
        if not order:
            raise HTTPException(status_code=404, detail="Pedido no encontrado")
        
        # Obtener chat del pedido
        chat_messages = await db.chat_messages.find({
            "chat_type": "order",
            "order_id": order_id
        }).sort("timestamp", -1).limit(10).to_list(length=10)
        
        # Obtener documentos
        documents = await db.order_documents.find({
            "order_id": order_id
        }).to_list(length=None)
        
        # Obtener actividad reciente
        activities = await db.activity_logs.find({
            "order_id": order_id
        }).sort("timestamp", -1).limit(10).to_list(length=10)
        
        # Construir contexto
        total_qty = float(order.get("Quantity", 0) or order.get("quantity", 0))
        delivered_qty = float(order.get("deliveredQuantity", 0) or order.get("QuantityDelivered", 0))
        pending_qty = total_qty - delivered_qty
        
        context = f"""
PEDIDO: {order.get('CodOrder', 'N/A')}
CLIENTE: {order.get('customerName', order.get('IDCustomer', 'N/A'))}
ARTÍCULO: {order.get('IDArticle', 'N/A')}
DESCRIPCIÓN: {order.get('description', order.get('DescripcionArticulo', 'N/A'))}

CANTIDADES:
- Total pedido: {total_qty}
- Entregado: {delivered_qty}
- Pendiente: {pending_qty}
- Progreso: {int((delivered_qty / total_qty * 100) if total_qty > 0 else 0)}%

FECHAS:
- Fecha pedido: {order.get('orderDate', order.get('OrderDate', 'N/A'))}
- Fecha entrega: {order.get('deliveryDate', order.get('DeliveryDate', 'N/A'))}

ESTADO: {order.get('status', order.get('Status', 'PENDING'))}
PRIORIDAD: {order.get('priority', order.get('Priority', 5))}

MENSAJES DE CHAT ({len(chat_messages)} recientes):
"""
        
        for msg in reversed(chat_messages):
            context += f"- {msg['sender_name']}: {msg['message'][:100]}\n"
        
        if not chat_messages:
            context += "- Sin mensajes aún\n"
        
        context += f"\nDOCUMENTOS ({len(documents)}):\n"
        for doc in documents:
            context += f"- {doc['file_name']} (subido por {doc['uploaded_by_name']})\n"
        
        if not documents:
            context += "- Sin documentos adjuntos\n"
        
        context += f"\nACTIVIDAD RECIENTE ({len(activities)} últimas acciones):\n"
        for act in activities:
            context += f"- {act['action']}: {act['description']}\n"
        
        if not activities:
            context += "- Sin actividad registrada\n"
        
        # Sistema de mensajes
        system_message = """Eres un asistente IA del ERP ENIGMA especializado en analizar pedidos de venta.

Tu tarea es generar un RESUMEN EJECUTIVO conciso y útil de la línea de pedido.

FORMATO DEL RESUMEN:
1. Estado General (1-2 líneas)
2. Aspectos Clave (2-3 puntos bullet)
3. Alerta/Recomendación (si aplica)

ENFOQUE:
- Ser conciso y directo
- Destacar información crítica
- Identificar problemas o retrasos
- Sugerir acciones si es necesario

LONGITUD: Máximo 150 palabras

Responde en español, tono profesional."""
        
        llm_chat = LlmChat(
            api_key=api_key,
            session_id=f"summary_{order_id}",
            system_message=system_message
        )
        
        prompt = f"{context}\n\nGenera un resumen ejecutivo de este pedido."
        user_msg = UserMessage(content=prompt)
        
        summary = llm_chat.send_message(messages=[user_msg], model="gemini-2.0-flash")
        
        return {
            "success": True,
            "order_id": order_id,
            "summary": summary,
            "context": {
                "total_qty": total_qty,
                "delivered_qty": delivered_qty,
                "pending_qty": pending_qty,
                "chat_count": len(chat_messages),
                "docs_count": len(documents),
                "activities_count": len(activities)
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generando resumen IA: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
