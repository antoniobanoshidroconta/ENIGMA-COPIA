"""Endpoints de exportación de reportes"""

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from typing import Dict, Any
import logging
import csv
import json
import io
from datetime import datetime
from .kpis import get_mock_data

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/export/orders")
async def export_orders(
    format: str = Query("csv", regex="^(csv|json)$"),
    status: str = Query(None)
) -> StreamingResponse:
    """
    Exportar pedidos a CSV o JSON
    """
    try:
        data = get_mock_data()
        orders = data["sales_headers"]
        
        # Filtrar por estado si se especifica
        if status:
            orders = [o for o in orders if o["status"] == status]
        
        if format == "csv":
            # Generar CSV
            output = io.StringIO()
            writer = csv.DictWriter(output, fieldnames=[
                "order_id", "customer_name", "order_date", "delivery_date",
                "status", "priority", "total_amount"
            ])
            writer.writeheader()
            
            for order in orders:
                writer.writerow({
                    "order_id": order["order_id"],
                    "customer_name": order["customer_name"],
                    "order_date": order["order_date"],
                    "delivery_date": order["delivery_date"],
                    "status": order["status"],
                    "priority": order.get("priority", "NORMAL"),
                    "total_amount": order["total_amount"]
                })
            
            output.seek(0)
            
            return StreamingResponse(
                iter([output.getvalue()]),
                media_type="text/csv",
                headers={
                    "Content-Disposition": f"attachment; filename=orders_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
                }
            )
        
        else:  # JSON
            json_data = json.dumps(orders, indent=2, default=str)
            
            return StreamingResponse(
                iter([json_data]),
                media_type="application/json",
                headers={
                    "Content-Disposition": f"attachment; filename=orders_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
                }
            )
        
    except Exception as e:
        logger.error(f"Error exportando pedidos: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/export/stock")
async def export_stock(
    format: str = Query("csv", regex="^(csv|json)$"),
    warehouse_id: str = Query(None)
) -> StreamingResponse:
    """
    Exportar stock a CSV o JSON
    """
    try:
        data = get_mock_data()
        stocks = data["stocks"]
        articles = data["articles"]
        
        # Filtrar por almacén si se especifica
        if warehouse_id:
            stocks = [s for s in stocks if s["warehouse_id"] == warehouse_id]
        
        # Enriquecer con info del artículo
        enriched_stock = []
        for stock in stocks:
            article = next((a for a in articles if a["article_id"] == stock["article_id"]), None)
            if article:
                enriched_stock.append({
                    "warehouse_id": stock["warehouse_id"],
                    "article_code": article["article_code"],
                    "description": article["description"],
                    "quantity": stock["quantity"],
                    "available_qty": stock["available_qty"],
                    "unit_price": article["unit_price"],
                    "total_value": stock["quantity"] * article["unit_price"]
                })
        
        if format == "csv":
            output = io.StringIO()
            writer = csv.DictWriter(output, fieldnames=[
                "warehouse_id", "article_code", "description", "quantity",
                "available_qty", "unit_price", "total_value"
            ])
            writer.writeheader()
            writer.writerows(enriched_stock)
            output.seek(0)
            
            return StreamingResponse(
                iter([output.getvalue()]),
                media_type="text/csv",
                headers={
                    "Content-Disposition": f"attachment; filename=stock_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
                }
            )
        
        else:  # JSON
            json_data = json.dumps(enriched_stock, indent=2, default=str)
            
            return StreamingResponse(
                iter([json_data]),
                media_type="application/json",
                headers={
                    "Content-Disposition": f"attachment; filename=stock_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
                }
            )
        
    except Exception as e:
        logger.error(f"Error exportando stock: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/export/kpis")
async def export_kpis() -> StreamingResponse:
    """
    Exportar KPIs en formato JSON
    """
    try:
        # Obtener KPIs desde el endpoint existente
        from .kpis import get_kpis
        kpis_response = await get_kpis()
        
        json_data = json.dumps(kpis_response, indent=2, default=str)
        
        return StreamingResponse(
            iter([json_data]),
            media_type="application/json",
            headers={
                "Content-Disposition": f"attachment; filename=kpis_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
            }
        )
        
    except Exception as e:
        logger.error(f"Error exportando KPIs: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))