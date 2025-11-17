"""Resúmenes con IA (Gemini) para pedidos y líneas"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any
import logging
import os
from dotenv import load_dotenv
from emergentintegrations.llm.chat import LlmChat, UserMessage
from .kpis import get_mock_data

load_dotenv()

logger = logging.getLogger(__name__)
router = APIRouter()

API_KEY = os.getenv("EMERGENT_LLM_KEY")


@router.get("/ai/order-summary/{order_id}")
async def get_order_summary_ai(order_id: str) -> Dict[str, Any]:
    """
    Generar resumen inteligente del pedido con Gemini
    """
    try:
        if not API_KEY:
            raise HTTPException(status_code=500, detail="API Key no configurada")
        
        data = get_mock_data()
        
        # Buscar pedido
        order = next((o for o in data["sales_headers"] if o["order_id"] == order_id), None)
        if not order:
            raise HTTPException(status_code=404, detail="Pedido no encontrado")
        
        # Obtener líneas
        lines = [l for l in data["sales_lines"] if l["order_id"] == order_id]
        
        # Construir contexto para IA
        context = f"""
PEDIDO: {order['order_id']}
CLIENTE: {order['customer_name']}
FECHA PEDIDO: {order['order_date']}
FECHA ENTREGA: {order['delivery_date']}
PRIORIDAD: {order['priority']}
ESTADO: {order['status']}
MONTO TOTAL: ${order['total_amount']}

LÍNEAS DEL PEDIDO:
"""
        
        for i, line in enumerate(lines, 1):
            context += f"""
Línea {i}:
  - Artículo: {line['article_code']} - {line['description']}
  - Cantidad: {line['quantity']} unidades
  - Enviado: {line.get('shipped_qty', 0)} unidades
  - Estado: {line['status']}
  - Valor: ${line['line_total']}
"""
        
        # Inicializar chat con Gemini
        chat = LlmChat(
            api_key=API_KEY,
            session_id=f"summary-{order_id}",
            system_message="""Eres un experto analista de operaciones y logística de HIDROCONTA.
Genera resúmenes ejecutivos concisos, profesionales y accionables.
Identifica problemas, riesgos y oportunidades.
Da recomendaciones específicas."""
        ).with_model("gemini", "gemini-2.0-flash")
        
        prompt = f"""{context}

Genera un resumen ejecutivo del pedido en español con:
1. Estado general (2-3 líneas)
2. Aspectos críticos o riesgos (si hay)
3. Próximos pasos recomendados
4. Nivel de atención requerido (Bajo/Medio/Alto/Crítico)

Sé conciso y directo."""
        
        user_message = UserMessage(text=prompt)
        summary = await chat.send_message(user_message)
        
        return {
            "success": True,
            "data": {
                "order_id": order_id,
                "summary": summary,
                "generated_at": "now",
                "model": "gemini-2.0-flash"
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generando resumen IA: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/ai/line-summary/{order_id}/{line_id}")
async def get_line_summary_ai(order_id: str, line_id: str) -> Dict[str, Any]:
    """
    Generar resumen inteligente de una línea específica con Gemini
    """
    try:
        if not API_KEY:
            raise HTTPException(status_code=500, detail="API Key no configurada")
        
        data = get_mock_data()
        
        # Buscar línea
        line = next((l for l in data["sales_lines"] if l["order_id"] == order_id and l["line_id"] == line_id), None)
        if not line:
            raise HTTPException(status_code=404, detail="Línea no encontrada")
        
        # Obtener artículo
        article = next((a for a in data["articles"] if a["article_id"] == line["article_id"]), None)
        
        # Stock disponible
        available_stock = sum(
            s["available_qty"] for s in data["stocks"]
            if s["article_id"] == line["article_id"]
        )
        
        context = f"""
LÍNEA DE PEDIDO:
Pedido: {order_id}
Línea: {line_id}
Artículo: {line['article_code']} - {line['description']}

DETALLES:
- Cantidad pedida: {line['quantity']} unidades
- Cantidad enviada: {line.get('shipped_qty', 0)} unidades
- Cantidad pendiente: {line['quantity'] - line.get('shipped_qty', 0)} unidades
- Estado: {line['status']}
- Precio unitario: ${line['unit_price']}
- Valor total línea: ${line['line_total']}

STOCK DISPONIBLE: {available_stock} unidades
"""
        
        if article:
            context += f"""
INFO ARTÍCULO:
- Lead time: {article['lead_time']} días
- Stock seguridad: {article['safety_stock']} unidades
- Punto reorden: {article['reorder_point']} unidades
"""
        
        chat = LlmChat(
            api_key=API_KEY,
            session_id=f"line-summary-{line_id}",
            system_message="""Eres un experto en gestión de operaciones de HIDROCONTA.
Analiza líneas de pedido identificando problemas y oportunidades."""
        ).with_model("gemini", "gemini-2.0-flash")
        
        prompt = f"""{context}

Analiza esta línea y proporciona:
1. Estado actual (1 línea)
2. Problema principal (si existe)
3. Acción recomendada inmediata
4. Responsable sugerido (Producción/Logística/Compras/Comercial)

Sé muy conciso."""
        
        user_message = UserMessage(text=prompt)
        summary = await chat.send_message(user_message)
        
        return {
            "success": True,
            "data": {
                "order_id": order_id,
                "line_id": line_id,
                "summary": summary,
                "generated_at": "now",
                "model": "gemini-2.0-flash"
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generando resumen de línea: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))