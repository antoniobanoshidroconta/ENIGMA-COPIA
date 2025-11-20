"""ENIGMA v4.0 - Sistema de Planificación y Control de Producción

Punto de entrada principal del backend FastAPI.
"""

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from dotenv import load_dotenv
from pathlib import Path
import os
import logging
import time

# Cargar variables de entorno
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Importar routers
from api.v1.endpoints import (
    kpis, production, gantt, analysis, search, chatbot, 
    order_tracking, notifications, exports, predictions, auth, ai_summaries,
    manufacturing_orders, purchases, structures, calculator, stock, dashboard, gantt_planner, data_manager,
    chat, sales_chatbot, order_documents, ai_order_summary
)

# Importar funciones de base de datos
from api.v1.database import connect_to_mongo, close_mongo_connection

# Configurar logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Crear aplicación FastAPI
app = FastAPI(
    title="ENIGMA v4.0",
    description="Sistema Empresarial de Planificación y Control de Producción",
    version="4.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)


# Middleware de seguridad
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Agregar headers de seguridad a todas las respuestas"""
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        response.headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';"
        return response


class LoggingMiddleware(BaseHTTPMiddleware):
    """Middleware de logging y auditoría de requests"""
    async def dispatch(self, request: Request, call_next):
        start_time = time.time()
        
        # Log de auditoría para acciones críticas
        if request.method in ["POST", "PUT", "DELETE", "PATCH"]:
            logger.warning(
                f"[AUDIT] {request.method} {request.url.path} - "
                f"Client: {request.client.host if request.client else 'Unknown'} - "
                f"User-Agent: {request.headers.get('user-agent', 'Unknown')}"
            )
        
        response = await call_next(request)
        process_time = time.time() - start_time
        
        # Log detallado con tiempo de respuesta
        log_level = logging.INFO if response.status_code < 400 else logging.ERROR
        logger.log(
            log_level,
            f"{request.method} {request.url.path} - "
            f"Status: {response.status_code} - "
            f"Time: {process_time:.3f}s"
        )
        
        return response


# Event handlers para MongoDB
@app.on_event("startup")
async def startup_db_client():
    """Conectar a MongoDB al iniciar"""
    await connect_to_mongo()
    logger.info("🚀 Aplicación iniciada - MongoDB conectado")

@app.on_event("shutdown")
async def shutdown_db_client():
    """Cerrar conexión MongoDB al apagar"""
    await close_mongo_connection()
    logger.info("🛑 Aplicación detenida - MongoDB desconectado")

# Aplicar middlewares
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(LoggingMiddleware)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


# Manejador global de errores
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Error no controlado: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "error": "Error interno del servidor",
            "detail": str(exc) if os.getenv("DEBUG", "false").lower() == "true" else None
        }
    )


# Incluir routers con prefijo /api
@app.get("/api")
async def root():
    return {
        "message": "ENIGMA v4.0 API",
        "version": "4.0.0",
        "status": "operational"
    }


@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "version": "4.0.0"
    }


# Registrar routers
app.include_router(auth.router, prefix="/api", tags=["Authentication"])
app.include_router(data_manager.router, prefix="/api", tags=["Data Manager - MongoDB"])
app.include_router(dashboard.router, prefix="/api", tags=["Dashboard"])
app.include_router(kpis.router, prefix="/api", tags=["KPIs"])
app.include_router(production.router, prefix="/api", tags=["Production"])
app.include_router(gantt.router, prefix="/api", tags=["Gantt"])
app.include_router(analysis.router, prefix="/api", tags=["Analysis"])
app.include_router(search.router, prefix="/api", tags=["Search"])
app.include_router(chatbot.router, prefix="/api", tags=["Chatbot"])
app.include_router(chat.router, prefix="/api", tags=["Chat System"])
app.include_router(sales_chatbot.router, prefix="/api", tags=["Sales Chatbot"])
app.include_router(order_documents.router, prefix="/api", tags=["Order Documents & Activity"])
app.include_router(ai_order_summary.router, prefix="/api", tags=["AI Order Summary"])
app.include_router(order_tracking.router, prefix="/api", tags=["Order Tracking"])
app.include_router(notifications.router, prefix="/api", tags=["Notifications"])
app.include_router(exports.router, prefix="/api", tags=["Exports"])
app.include_router(predictions.router, prefix="/api", tags=["Predictions & Analytics"])
app.include_router(ai_summaries.router, prefix="/api", tags=["AI Summaries"])
app.include_router(manufacturing_orders.router, prefix="/api", tags=["Manufacturing Orders"])
app.include_router(purchases.router, prefix="/api", tags=["Purchases"])
app.include_router(structures.router, prefix="/api", tags=["Structures"])
app.include_router(calculator.router, prefix="/api", tags=["Calculator"])
app.include_router(stock.router, prefix="/api", tags=["Stock"])
app.include_router(gantt_planner.router, prefix="/api", tags=["Gantt Planner"])


@app.on_event("startup")
async def startup_event():
    logger.info("=" * 60)
    logger.info("ENIGMA v4.0 - Sistema de Planificación y Control")
    logger.info("Backend iniciado correctamente")
    logger.info(f"Environment: {os.getenv('ENVIRONMENT', 'development')}")
    logger.info("=" * 60)


@app.on_event("shutdown")
async def shutdown_event():
    logger.info("ENIGMA v4.0 - Cerrando aplicación")