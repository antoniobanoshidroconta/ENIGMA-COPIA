"""Inicializador de base de datos con datos estructurados"""

from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
from datetime import date, datetime, timezone, timedelta
import random
from .mock_data import (
    generate_mock_warehouses,
    generate_mock_articles,
    generate_mock_stock,
    generate_mock_purchase_orders,
    generate_mock_sales_orders,
    generate_mock_manufacturing_orders
)
import logging

logger = logging.getLogger(__name__)


async def init_database(db):
    """Inicializar base de datos con datos estructurados"""
    
    try:
        # Verificar si ya hay datos
        existing_articles = await db.articles.count_documents({})
        
        if existing_articles > 0:
            logger.info("Base de datos ya inicializada")
            return
        
        logger.info("Inicializando base de datos...")
        
        # Generar datos
        warehouses = generate_mock_warehouses()
        articles = generate_mock_articles(50)
        stocks = generate_mock_stock(articles, warehouses)
        purchase_headers, purchase_lines = generate_mock_purchase_orders(articles, 30)
        sales_headers, sales_lines = generate_mock_sales_orders(articles, 40)
        manufacturing_orders = generate_mock_manufacturing_orders(articles, 20)
        
        # Insertar en MongoDB
        await db.warehouses.insert_many(warehouses)
        logger.info(f"✓ {len(warehouses)} almacenes insertados")
        
        await db.articles.insert_many(articles)
        logger.info(f"✓ {len(articles)} artículos insertados")
        
        await db.stocks.insert_many(stocks)
        logger.info(f"✓ {len(stocks)} registros de stock insertados")
        
        await db.purchase_orders_headers.insert_many(purchase_headers)
        await db.purchase_orders_lines.insert_many(purchase_lines)
        logger.info(f"✓ {len(purchase_headers)} pedidos de compra insertados")
        
        await db.sales_orders_headers.insert_many(sales_headers)
        await db.sales_orders_lines.insert_many(sales_lines)
        logger.info(f"✓ {len(sales_headers)} pedidos de venta insertados")
        
        await db.manufacturing_orders.insert_many(manufacturing_orders)
        logger.info(f"✓ {len(manufacturing_orders)} órdenes de fabricación insertadas")
        
        # Crear índices
        await create_indexes(db)
        
        logger.info("✅ Base de datos inicializada correctamente")
        
    except Exception as e:
        logger.error(f"Error inicializando base de datos: {str(e)}")
        raise


async def create_indexes(db):
    """Crear índices para mejorar performance"""
    
    # Artículos
    await db.articles.create_index("article_code")
    await db.articles.create_index("category")
    await db.articles.create_index("family")
    
    # Stock
    await db.stocks.create_index("article_id")
    await db.stocks.create_index("warehouse_id")
    await db.stocks.create_index([("article_id", 1), ("warehouse_id", 1)])
    
    # Pedidos de venta
    await db.sales_orders_headers.create_index("order_id")
    await db.sales_orders_headers.create_index("customer_name")
    await db.sales_orders_headers.create_index("status")
    await db.sales_orders_headers.create_index("delivery_date")
    
    await db.sales_orders_lines.create_index("order_id")
    await db.sales_orders_lines.create_index("article_id")
    await db.sales_orders_lines.create_index("status")
    
    # Pedidos de compra
    await db.purchase_orders_headers.create_index("order_id")
    await db.purchase_orders_lines.create_index("order_id")
    
    # Órdenes de fabricación
    await db.manufacturing_orders.create_index("fab_order_id")
    await db.manufacturing_orders.create_index("article_id")
    await db.manufacturing_orders.create_index("status")
    
    logger.info("✓ Índices creados")