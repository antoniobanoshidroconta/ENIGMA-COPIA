"""Analysis Endpoints (ABC, Dead Stock, Supplier Scorecard)"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
import logging
from datetime import date, timedelta
from .kpis import get_mock_data

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/abc_analysis")
async def get_abc_analysis() -> Dict[str, Any]:
    """
    Análisis ABC de artículos
    """
    try:
        data = get_mock_data()
        articles = data["articles"]
        sales_lines = data["sales_lines"]

        # Calcular valor de ventas por artículo
        article_sales = {}
        for line in sales_lines:
            article_id = line["article_id"]
            if article_id not in article_sales:
                article_sales[article_id] = 0
            article_sales[article_id] += line["line_total"]

        # Clasificar según valor acumulado
        sorted_articles = sorted(
            [(aid, value) for aid, value in article_sales.items()],
            key=lambda x: x[1],
            reverse=True
        )

        total_value = sum(article_sales.values())
        cumulative = 0
        classified = []

        for article_id, value in sorted_articles:
            cumulative += value
            percentage = (cumulative / total_value * 100) if total_value > 0 else 0

            if percentage <= 80:
                category = "A"
            elif percentage <= 95:
                category = "B"
            else:
                category = "C"

            article_info = next((a for a in articles if a["article_id"] == article_id), None)
            if article_info:
                classified.append({
                    "article_id": article_id,
                    "article_code": article_info["article_code"],
                    "description": article_info["description"],
                    "sales_value": round(value, 2),
                    "percentage_contribution": round((value / total_value * 100), 2),
                    "abc_category": category
                })

        # Agrupar por categoría
        category_summary = {
            "A": len([c for c in classified if c["abc_category"] == "A"]),
            "B": len([c for c in classified if c["abc_category"] == "B"]),
            "C": len([c for c in classified if c["abc_category"] == "C"])
        }

        return {
            "success": True,
            "data": {
                "summary": category_summary,
                "total_value": round(total_value, 2),
                "articles": classified
            }
        }

    except Exception as e:
        logger.error(f"Error en análisis ABC: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dead_stock")
async def get_dead_stock(days_threshold: int = 90) -> Dict[str, Any]:
    """
    Identificar stock muerto (sin movimiento)
    """
    try:
        data = get_mock_data()
        stocks = data["stocks"]
        articles = data["articles"]
        sales_lines = data["sales_lines"]

        # Simular último movimiento
        cutoff_date = date.today() - timedelta(days=days_threshold)

        # Artículos con ventas recientes
        recent_sales = set()
        for line in sales_lines:
            # Simulamos que todos los pedidos son recientes
            if date.today() - timedelta(days=30) <= date.today():
                recent_sales.add(line["article_id"])

        dead_stock_items = []
        for stock in stocks:
            article_id = stock["article_id"]
            if article_id not in recent_sales and stock["quantity"] > 0:
                article_info = next((a for a in articles if a["article_id"] == article_id), None)
                if article_info:
                    dead_value = stock["quantity"] * article_info["unit_price"]
                    dead_stock_items.append({
                        "article_id": article_id,
                        "article_code": article_info["article_code"],
                        "description": article_info["description"],
                        "warehouse_id": stock["warehouse_id"],
                        "quantity": stock["quantity"],
                        "unit_price": article_info["unit_price"],
                        "total_value": round(dead_value, 2),
                        "days_without_movement": days_threshold
                    })

        total_dead_value = sum(item["total_value"] for item in dead_stock_items)

        return {
            "success": True,
            "data": {
                "summary": {
                    "total_items": len(dead_stock_items),
                    "total_value": round(total_dead_value, 2),
                    "days_threshold": days_threshold
                },
                "items": dead_stock_items
            }
        }

    except Exception as e:
        logger.error(f"Error identificando stock muerto: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/supplier_scorecard")
async def get_supplier_scorecard() -> Dict[str, Any]:
    """
    Scorecard de rendimiento de proveedores
    """
    try:
        data = get_mock_data()
        purchase_headers = data["purchase_headers"]
        purchase_lines = data["purchase_lines"]

        # Calcular métricas por proveedor
        suppliers = {}

        for header in purchase_headers:
            supplier_id = header["supplier_id"]
            if supplier_id not in suppliers:
                suppliers[supplier_id] = {
                    "supplier_id": supplier_id,
                    "supplier_name": header["supplier_name"],
                    "total_orders": 0,
                    "completed_orders": 0,
                    "total_value": 0,
                    "on_time_deliveries": 0,
                    "late_deliveries": 0
                }

            suppliers[supplier_id]["total_orders"] += 1
            suppliers[supplier_id]["total_value"] += header["total_amount"]

            if header["status"] == "RECEIVED":
                suppliers[supplier_id]["completed_orders"] += 1
                # Simular on-time vs late
                if date.fromisoformat(header["expected_date"]) >= date.today():
                    suppliers[supplier_id]["on_time_deliveries"] += 1
                else:
                    suppliers[supplier_id]["late_deliveries"] += 1

        # Calcular ratios y scores
        scorecard = []
        for supplier_data in suppliers.values():
            total_deliveries = supplier_data["on_time_deliveries"] + supplier_data["late_deliveries"]
            on_time_rate = (
                round((supplier_data["on_time_deliveries"] / total_deliveries * 100), 2)
                if total_deliveries > 0 else 0
            )

            completion_rate = (
                round((supplier_data["completed_orders"] / supplier_data["total_orders"] * 100), 2)
                if supplier_data["total_orders"] > 0 else 0
            )

            # Score general (promedio ponderado)
            overall_score = round((on_time_rate * 0.6 + completion_rate * 0.4), 2)

            scorecard.append({
                "supplier_id": supplier_data["supplier_id"],
                "supplier_name": supplier_data["supplier_name"],
                "total_orders": supplier_data["total_orders"],
                "total_value": round(supplier_data["total_value"], 2),
                "on_time_rate": on_time_rate,
                "completion_rate": completion_rate,
                "overall_score": overall_score,
                "performance": "Excellent" if overall_score >= 90 else "Good" if overall_score >= 75 else "Fair" if overall_score >= 60 else "Poor"
            })

        # Ordenar por score
        scorecard.sort(key=lambda x: x["overall_score"], reverse=True)

        return {
            "success": True,
            "data": {
                "summary": {
                    "total_suppliers": len(scorecard),
                    "average_score": round(sum(s["overall_score"] for s in scorecard) / len(scorecard), 2) if scorecard else 0
                },
                "suppliers": scorecard
            }
        }

    except Exception as e:
        logger.error(f"Error en scorecard de proveedores: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))