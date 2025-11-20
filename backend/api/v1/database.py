"""
Configuración de MongoDB y utilidades de base de datos
"""
from motor.motor_asyncio import AsyncIOMotorClient
from typing import Optional
import os
import logging

logger = logging.getLogger(__name__)

# Cliente MongoDB global
mongo_client: Optional[AsyncIOMotorClient] = None
db = None

def get_database():
    """Obtener instancia de la base de datos"""
    return db

async def connect_to_mongo():
    """Conectar a MongoDB al iniciar la aplicación"""
    global mongo_client, db
    
    try:
        mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
        db_name = os.environ.get("DB_NAME", "enigma_db")
        
        mongo_client = AsyncIOMotorClient(mongo_url)
        db = mongo_client[db_name]
        
        # Verificar conexión
        await mongo_client.admin.command('ping')
        logger.info(f"✅ Conectado a MongoDB: {db_name}")
        
        # Crear índices de texto en todas las colecciones
        collections = [
            "articles", "stock", "warehouses", "purchase_orders",
            "sales_orders", "bom_structure", "manufacturing_orders",
            "mo_tasks", "mo_materials"
        ]
        
        for collection_name in collections:
            try:
                # Crear índice de texto en todos los campos
                await db[collection_name].create_index([("$**", "text")])
                logger.info(f"  → Índice de texto creado en: {collection_name}")
            except Exception as e:
                # El índice ya existe, continuar
                logger.debug(f"  → Índice ya existe en {collection_name}: {str(e)}")
        
        return db
        
    except Exception as e:
        logger.error(f"❌ Error conectando a MongoDB: {str(e)}")
        raise

async def close_mongo_connection():
    """Cerrar conexión MongoDB al apagar la aplicación"""
    global mongo_client
    if mongo_client:
        mongo_client.close()
        logger.info("🔌 Conexión MongoDB cerrada")
