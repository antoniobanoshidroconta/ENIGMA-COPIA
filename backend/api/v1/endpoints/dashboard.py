"""Endpoints para Dashboard con KPIs rediseñados"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any
import logging

from ..utils.mock_data_comprehensive import (
    generate_mock_manufacturing_orders,
    generate_mock_articles,
    generate_mock_stock,
    generate_mock_warehouses,
    generate_mock_purchase_orders,
    generate_mock_suppliers
)

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache de datos
_cache = {}


def get_cached_data():
    global _cache
    if not _cache:
        articles = generate_mock_articles(50)
        warehouses = generate_mock_warehouses()
        suppliers = generate_mock_suppliers()
        
        _cache = {
            "articles": articles,
            "warehouses": warehouses,
            "suppliers": suppliers,
            "manufacturing_orders": generate_mock_manufacturing_orders(30, articles),
            "stock": generate_mock_stock(articles, warehouses),
            "purchase_orders": generate_mock_purchase_orders(suppliers, 25)
        }
    return _cache


@router.get("/dashboard/kpis")
async def get_dashboard_kpis() -> Dict[str, Any]:
    """
    Obtener KPIs principales del dashboard rediseñado
    - Órdenes de fabricación por estado
    - Balance de stock (crítico, bajo, normal)
    - Estado de compras
    - Alertas y notificaciones
    """
    try:
        data = get_cached_data()
        
        # === KPIs DE ÓRDENES DE FABRICACIÓN ===
        mo_orders = data["manufacturing_orders"]
        
        mo_in_progress = len([o for o in mo_orders if o["IDMOSituation"] == "IN_PROGRESS"])
        mo_planned = len([o for o in mo_orders if o["IDMOSituation"] == "PLANNED"])
        mo_launched = len([o for o in mo_orders if o["IDMOSituation"] == "LAUNCHED"])
        mo_completed = len([o for o in mo_orders if o["IDMOSituation"] == "COMPLETED"])
        mo_paused = len([o for o in mo_orders if o["IDMOSituation"] == "PAUSED"])
        
        # Órdenes suministrables (completadas o con alta prioridad)
        mo_suppliable = len([o for o in mo_orders if o["IDMOSituation"] in ["COMPLETED", "LAUNCHED"] and o["Priority"] >= 7])
        
        # Órdenes pendientes de material (simulación basada en estado)
        mo_pending_material = len([o for o in mo_orders if o["IDMOSituation"] == "PAUSED"])
        
        # Órdenes no fabricables (canceladas o bloqueadas)
        mo_non_fabricable = len([o for o in mo_orders if o["IDMOSituation"] in ["CANCELLED"]])
        
        # === KPIs DE STOCK CON FÓRMULA DE BALANCE ===
        stock = data["stock"]
        articles = data["articles"]
        purchase_orders = data["purchase_orders"]
        
        # Calcular compras pendientes por artículo (simulado)
        purchase_pending_by_article = {}
        # En producción: sumar cantidades pendientes de PUROrderLine por artículo
        
        # Calcular ventas pendientes por artículo (simulado)
        sales_pending_by_article = {}
        # En producción: sumar cantidades pendientes de FACOrderLineSL por artículo
        
        # Calcular consumos fabricación por artículo (simulado)
        manufacturing_consumption_by_article = {}
        # En producción: sumar consumos de CPRMOMaterial por artículo
        
        # Agrupar stock por artículo y calcular BALANCE
        stock_by_article = {}
        for stock_entry in stock:
            article_id = stock_entry["IDArticle"]
            if article_id not in stock_by_article:
                article = next((a for a in articles if a["IDArticle"] == article_id), None)
                stock_actual = 0
                stock_by_article[article_id] = {
                    "IDArticle": article_id,
                    "MinimumStock": article["MinimumStock"] if article else 0,
                    "StockActual": 0,
                    "TotalAvailable": 0,
                    "TotalValue": 0,
                    "Balance": 0
                }
            stock_by_article[article_id]["StockActual"] += stock_entry["Quantity"]
            stock_by_article[article_id]["TotalAvailable"] += stock_entry["AvailableQuantity"]
            stock_by_article[article_id]["TotalValue"] += stock_entry["TotalValue"]
        
        # Calcular Balance para cada artículo
        # Balance = Stock Actual + Compras Pendientes - Ventas Pendientes - Consumos Fabricación - Stock Mínimo
        for article_id, stock_info in stock_by_article.items():
            compras_pendientes = purchase_pending_by_article.get(article_id, 0)
            ventas_pendientes = sales_pending_by_article.get(article_id, 0)
            consumos_fab = manufacturing_consumption_by_article.get(article_id, 0)
            
            balance = (
                stock_info["StockActual"] 
                + compras_pendientes 
                - ventas_pendientes 
                - consumos_fab 
                - stock_info["MinimumStock"]
            )
            stock_info["Balance"] = balance
        
        # Clasificar por balance
        stock_bajo_balance = len([s for s in stock_by_article.values() if s["Balance"] < 0])
        stock_ok_balance = len([s for s in stock_by_article.values() if s["Balance"] >= 0])
        
        # Mantener clasificación antigua para retrocompatibilidad
        stock_critical = len([s for s in stock_by_article.values() if s["TotalAvailable"] <= 0])
        stock_low = len([s for s in stock_by_article.values() if 0 < s["TotalAvailable"] < s["MinimumStock"]])
        stock_normal = len([s for s in stock_by_article.values() if s["TotalAvailable"] >= s["MinimumStock"]])
        stock_total_value = sum(s["TotalValue"] for s in stock_by_article.values())
        
        # === KPIs DE COMPRAS ===
        purchase_orders = data["purchase_orders"]
        
        purchases_pending = len([p for p in purchase_orders if p["Status"] == "PENDING"])
        purchases_confirmed = len([p for p in purchase_orders if p["Status"] == "CONFIRMED"])
        purchases_partial = len([p for p in purchase_orders if p["Status"] == "PARTIAL"])
        purchases_completed = len([p for p in purchase_orders if p["Status"] == "COMPLETED"])
        purchases_total_amount = sum(p["TotalAmount"] for p in purchase_orders)
        
        # === ALERTAS Y NOTIFICACIONES ===
        alerts = []
        
        if stock_bajo_balance > 0:
            alerts.append({
                "type": "critical",
                "category": "balance",
                "message": f"{stock_bajo_balance} artículos BAJO BALANCE (Balance < 0)",
                "priority": "high"
            })
        
        if stock_critical > 0:
            alerts.append({
                "type": "critical",
                "category": "stock",
                "message": f"{stock_critical} artículos sin stock disponible",
                "priority": "high"
            })
        
        if stock_low > 0:
            alerts.append({
                "type": "warning",
                "category": "stock",
                "message": f"{stock_low} artículos con stock bajo",
                "priority": "medium"
            })
        
        if mo_pending_material > 0:
            alerts.append({
                "type": "warning",
                "category": "production",
                "message": f"{mo_pending_material} órdenes pausadas por falta de material",
                "priority": "high"
            })
        
        if purchases_pending > 5:
            alerts.append({
                "type": "info",
                "category": "purchases",
                "message": f"{purchases_pending} pedidos de compra pendientes de confirmar",
                "priority": "medium"
            })
        
        # === RESUMEN DE KPIS ===
        kpis = {
            "manufacturing_orders": {
                "total": len(mo_orders),
                "in_progress": mo_in_progress,
                "planned": mo_planned,
                "launched": mo_launched,
                "completed": mo_completed,
                "paused": mo_paused,
                "suppliable": mo_suppliable,
                "pending_material": mo_pending_material,
                "non_fabricable": mo_non_fabricable,
                "by_status": {
                    "IN_PROGRESS": mo_in_progress,
                    "PLANNED": mo_planned,
                    "LAUNCHED": mo_launched,
                    "COMPLETED": mo_completed,
                    "PAUSED": mo_paused
                }
            },
            "stock_balance": {
                "total_articles": len(stock_by_article),
                "bajo_balance": stock_bajo_balance,
                "ok_balance": stock_ok_balance,
                "critical": stock_critical,
                "low": stock_low,
                "normal": stock_normal,
                "total_value": round(stock_total_value, 2),
                "status_distribution": {
                    "critical": stock_critical,
                    "low": stock_low,
                    "normal": stock_normal
                },
                "balance_distribution": {
                    "bajo_balance": stock_bajo_balance,
                    "ok_balance": stock_ok_balance
                }
            },
            "purchases": {
                "total": len(purchase_orders),
                "pending": purchases_pending,
                "confirmed": purchases_confirmed,
                "partial": purchases_partial,
                "completed": purchases_completed,
                "total_amount": round(purchases_total_amount, 2),
                "by_status": {
                    "PENDING": purchases_pending,
                    "CONFIRMED": purchases_confirmed,
                    "PARTIAL": purchases_partial,
                    "COMPLETED": purchases_completed
                }
            },
            "alerts": alerts,
            "alerts_count": len(alerts)
        }
        
        return {
            "success": True,
            "data": kpis
        }
    except Exception as e:
        logger.error(f"Error fetching dashboard KPIs: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener KPIs del dashboard")


@router.get("/dashboard/recent_activity")
async def get_recent_activity() -> Dict[str, Any]:
    """
    Obtener actividad reciente para el dashboard
    """
    try:
        data = get_cached_data()
        
        # Ordenar órdenes de fabricación por fecha de actualización (más recientes primero)
        recent_mos = sorted(
            data["manufacturing_orders"],
            key=lambda x: x["UpdatedAt"],
            reverse=True
        )[:5]
        
        # Pedidos de compra recientes
        recent_purchases = sorted(
            data["purchase_orders"],
            key=lambda x: x["UpdatedAt"],
            reverse=True
        )[:5]
        
        return {
            "success": True,
            "data": {
                "recent_manufacturing_orders": recent_mos,
                "recent_purchases": recent_purchases
            }
        }
    except Exception as e:
        logger.error(f"Error fetching recent activity: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener actividad reciente")


@router.get("/dashboard/charts")
async def get_dashboard_charts() -> Dict[str, Any]:
    """
    Obtener datos para gráficos del dashboard
    """
    try:
        data = get_cached_data()
        
        # Distribución de órdenes de fabricación por estado
        mo_orders = data["manufacturing_orders"]
        mo_status_distribution = {}
        for status in ["CREATED", "PLANNED", "LAUNCHED", "IN_PROGRESS", "PAUSED", "COMPLETED", "CLOSED", "CANCELLED"]:
            mo_status_distribution[status] = len([o for o in mo_orders if o["IDMOSituation"] == status])
        
        # Distribución de stock
        stock = data["stock"]
        articles = data["articles"]
        
        stock_by_article = {}
        for stock_entry in stock:
            article_id = stock_entry["IDArticle"]
            if article_id not in stock_by_article:
                article = next((a for a in articles if a["IDArticle"] == article_id), None)
                stock_by_article[article_id] = {
                    "MinimumStock": article["MinimumStock"] if article else 0,
                    "TotalAvailable": 0
                }
            stock_by_article[article_id]["TotalAvailable"] += stock_entry["AvailableQuantity"]
        
        stock_critical = len([s for s in stock_by_article.values() if s["TotalAvailable"] <= 0])
        stock_low = len([s for s in stock_by_article.values() if 0 < s["TotalAvailable"] < s["MinimumStock"]])
        stock_normal = len([s for s in stock_by_article.values() if s["TotalAvailable"] >= s["MinimumStock"]])
        
        return {
            "success": True,
            "data": {
                "mo_status_distribution": mo_status_distribution,
                "stock_status_distribution": {
                    "critical": stock_critical,
                    "low": stock_low,
                    "normal": stock_normal
                }
            }
        }
    except Exception as e:
        logger.error(f"Error fetching dashboard charts: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener datos de gráficos")
