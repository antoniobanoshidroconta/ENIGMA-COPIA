"""Endpoints de predicciones y analytics avanzado"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any, List
import logging
from datetime import date, timedelta
import random
from .kpis import get_mock_data

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/predictions/demand")
async def predict_demand(
    article_id: str = Query(None),
    days_ahead: int = Query(30, ge=7, le=90)
) -> Dict[str, Any]:
    """
    Predecir demanda futura basada en histórico
    (Simulación - en producción usaría ML real)
    """
    try:
        data = get_mock_data()
        
        if article_id:
            articles = [a for a in data["articles"] if a["article_id"] == article_id]
        else:
            # Top 10 artículos por ventas
            articles = data["articles"][:10]
        
        predictions = []
        
        for article in articles:
            # Simular predicción basada en tendencia
            sales_lines = [l for l in data["sales_lines"] if l["article_id"] == article["article_id"]]
            
            if not sales_lines:
                continue
            
            # Calcular demanda histórica
            historical_demand = sum(l["quantity"] for l in sales_lines)
            avg_daily_demand = historical_demand / 30  # Simular 30 días de histórico
            
            # Predicción con variación
            predicted_demand = avg_daily_demand * days_ahead * random.uniform(0.9, 1.15)
            
            # Generar serie temporal
            forecast_series = []
            for day in range(days_ahead):
                forecast_date = date.today() + timedelta(days=day)
                daily_forecast = avg_daily_demand * random.uniform(0.8, 1.2)
                
                forecast_series.append({
                    "date": forecast_date.isoformat(),
                    "predicted_quantity": round(daily_forecast, 2)
                })
            
            # Calcular stock recomendado
            current_stock = sum(
                s["quantity"] for s in data["stocks"]
                if s["article_id"] == article["article_id"]
            )
            
            recommended_stock = predicted_demand + article["safety_stock"]
            needs_reorder = current_stock < recommended_stock
            
            predictions.append({
                "article_id": article["article_id"],
                "article_code": article["article_code"],
                "description": article["description"],
                "current_stock": current_stock,
                "historical_demand": round(historical_demand, 2),
                "avg_daily_demand": round(avg_daily_demand, 2),
                "predicted_demand": round(predicted_demand, 2),
                "recommended_stock": round(recommended_stock, 2),
                "needs_reorder": needs_reorder,
                "reorder_quantity": round(max(0, recommended_stock - current_stock), 2),
                "confidence": random.uniform(0.75, 0.95),
                "forecast_series": forecast_series[:7]  # Primeros 7 días
            })
        
        # Ordenar por necesidad de reorden
        predictions.sort(key=lambda x: x["needs_reorder"], reverse=True)
        
        return {
            "success": True,
            "data": {
                "predictions": predictions,
                "days_ahead": days_ahead,
                "total_articles": len(predictions),
                "articles_needing_reorder": sum(1 for p in predictions if p["needs_reorder"])
            }
        }
        
    except Exception as e:
        logger.error(f"Error en predicción de demanda: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/predictions/stock_alerts")
async def get_stock_alerts() -> Dict[str, Any]:
    """
    Obtener alertas proactivas de stock
    """
    try:
        data = get_mock_data()
        alerts = []
        
        for article in data["articles"]:
            current_stock = sum(
                s["quantity"] for s in data["stocks"]
                if s["article_id"] == article["article_id"]
            )
            
            # Alertas por nivel de stock
            if current_stock <= 0:
                alerts.append({
                    "severity": "critical",
                    "type": "OUT_OF_STOCK",
                    "article_code": article["article_code"],
                    "description": article["description"],
                    "current_stock": current_stock,
                    "safety_stock": article["safety_stock"],
                    "message": f"Artículo sin stock disponible",
                    "recommended_action": "Emitir pedido de compra urgente"
                })
            elif current_stock < article["reorder_point"]:
                alerts.append({
                    "severity": "high",
                    "type": "BELOW_REORDER_POINT",
                    "article_code": article["article_code"],
                    "description": article["description"],
                    "current_stock": current_stock,
                    "reorder_point": article["reorder_point"],
                    "message": f"Stock por debajo del punto de reorden ({current_stock}/{article['reorder_point']})",
                    "recommended_action": "Generar pedido de compra"
                })
            elif current_stock < article["safety_stock"]:
                alerts.append({
                    "severity": "medium",
                    "type": "BELOW_SAFETY_STOCK",
                    "article_code": article["article_code"],
                    "description": article["description"],
                    "current_stock": current_stock,
                    "safety_stock": article["safety_stock"],
                    "message": f"Stock por debajo del nivel de seguridad",
                    "recommended_action": "Monitorear consumo"
                })
        
        # Ordenar por severidad
        severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        alerts.sort(key=lambda x: severity_order[x["severity"]])
        
        return {
            "success": True,
            "data": {
                "alerts": alerts[:20],  # Primeras 20
                "total_alerts": len(alerts),
                "by_severity": {
                    "critical": len([a for a in alerts if a["severity"] == "critical"]),
                    "high": len([a for a in alerts if a["severity"] == "high"]),
                    "medium": len([a for a in alerts if a["severity"] == "medium"])
                }
            }
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo alertas de stock: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/analytics/trends")
async def get_trends(
    metric: str = Query("sales", regex="^(sales|stock|production)$"),
    period_days: int = Query(30, ge=7, le=365)
) -> Dict[str, Any]:
    """
    Obtener tendencias y análisis de series temporales
    """
    try:
        data = get_mock_data()
        
        # Generar serie temporal simulada
        trend_data = []
        
        for day in range(period_days):
            trend_date = date.today() - timedelta(days=period_days - day - 1)
            
            if metric == "sales":
                # Simular ventas con tendencia creciente y estacionalidad
                base_value = 150000 + (day * 500)  # Tendencia creciente
                seasonal = 20000 * (1 + 0.3 * (day % 7) / 7)  # Estacionalidad semanal
                noise = random.uniform(-10000, 10000)
                value = base_value + seasonal + noise
                
            elif metric == "stock":
                # Simular nivel de stock
                value = 500000 + random.uniform(-50000, 50000)
                
            else:  # production
                # Simular producción
                value = 80 + random.uniform(-15, 15)
            
            trend_data.append({
                "date": trend_date.isoformat(),
                "value": round(value, 2)
            })
        
        # Calcular estadísticas
        values = [d["value"] for d in trend_data]
        avg_value = sum(values) / len(values)
        min_value = min(values)
        max_value = max(values)
        
        # Calcular tendencia (simple)
        first_half_avg = sum(values[:len(values)//2]) / (len(values)//2)
        second_half_avg = sum(values[len(values)//2:]) / (len(values) - len(values)//2)
        trend = "increasing" if second_half_avg > first_half_avg else "decreasing"
        
        return {
            "success": True,
            "data": {
                "metric": metric,
                "period_days": period_days,
                "trend": trend,
                "statistics": {
                    "average": round(avg_value, 2),
                    "minimum": round(min_value, 2),
                    "maximum": round(max_value, 2),
                    "range": round(max_value - min_value, 2)
                },
                "series": trend_data
            }
        }
        
    except Exception as e:
        logger.error(f"Error obteniendo tendencias: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))