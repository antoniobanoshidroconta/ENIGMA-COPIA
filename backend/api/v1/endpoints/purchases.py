"""Endpoints para Pedidos de Compra"""

from fastapi import APIRouter, HTTPException, Query, UploadFile, File
from typing import Dict, Any, Optional
import logging
import csv
import io
from datetime import datetime, timezone
import uuid

from ..utils.mock_data_comprehensive import (
    generate_mock_purchase_orders,
    generate_mock_suppliers,
    generate_mock_articles,
    generate_mock_purchase_order_lines
)

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache de datos
_suppliers_cache = None
_articles_cache = None
_purchase_orders_cache = None


def get_suppliers_cache():
    global _suppliers_cache
    if _suppliers_cache is None:
        _suppliers_cache = generate_mock_suppliers()
    return _suppliers_cache


def get_articles_cache():
    global _articles_cache
    if _articles_cache is None:
        _articles_cache = generate_mock_articles(50)
    return _articles_cache


def get_purchase_orders_cache():
    global _purchase_orders_cache
    if _purchase_orders_cache is None:
        _purchase_orders_cache = generate_mock_purchase_orders(get_suppliers_cache(), 25)
    return _purchase_orders_cache


@router.get("/purchases")
async def get_purchase_orders(
    status: Optional[str] = Query(None, description="Filtrar por estado"),
    supplier_id: Optional[str] = Query(None, description="Filtrar por proveedor")
) -> Dict[str, Any]:
    """
    Obtener todos los pedidos de compra con filtros opcionales
    """
    try:
        orders = get_purchase_orders_cache()
        
        # Aplicar filtros
        filtered_orders = orders
        if status:
            filtered_orders = [o for o in filtered_orders if o["Status"] == status]
        if supplier_id:
            filtered_orders = [o for o in filtered_orders if o["IDSupplier"] == supplier_id]
        
        # Calcular métricas
        total = len(filtered_orders)
        by_status = {}
        for st in ["PENDING", "CONFIRMED", "PARTIAL", "COMPLETED", "CANCELLED"]:
            by_status[st] = len([o for o in filtered_orders if o["Status"] == st])
        
        total_amount = sum(o["TotalAmount"] for o in filtered_orders)
        
        return {
            "success": True,
            "data": {
                "orders": filtered_orders,
                "total": total,
                "metrics": {
                    "total": total,
                    "by_status": by_status,
                    "total_amount": round(total_amount, 2)
                }
            }
        }
    except Exception as e:
        logger.error(f"Error fetching purchase orders: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener pedidos de compra")


@router.get("/purchases/{order_id}")
async def get_purchase_order_detail(order_id: str) -> Dict[str, Any]:
    """
    Obtener detalle completo de un pedido de compra específico
    """
    try:
        orders = get_purchase_orders_cache()
        order = next((o for o in orders if o["IDOrder"] == order_id), None)
        
        if not order:
            raise HTTPException(status_code=404, detail="Pedido de compra no encontrado")
        
        # Generar líneas para este pedido
        lines = generate_mock_purchase_order_lines(order_id, get_articles_cache(), order.get("LineCount", 5))
        
        order_detail = {
            **order,
            "lines": lines
        }
        
        return {
            "success": True,
            "data": order_detail
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching purchase order detail: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener detalle de pedido")


@router.get("/suppliers")
async def get_suppliers() -> Dict[str, Any]:
    """
    Obtener lista de proveedores
    """
    try:
        suppliers = get_suppliers_cache()
        active_suppliers = [s for s in suppliers if s["Active"]]
        
        return {
            "success": True,
            "data": {
                "suppliers": suppliers,
                "total": len(suppliers),
                "active": len(active_suppliers)
            }
        }
    except Exception as e:
        logger.error(f"Error fetching suppliers: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener proveedores")


@router.get("/suppliers/{supplier_id}")
async def get_supplier_detail(supplier_id: str) -> Dict[str, Any]:
    """
    Obtener detalle de un proveedor específico
    """
    try:
        suppliers = get_suppliers_cache()
        supplier = next((s for s in suppliers if s["IDSupplier"] == supplier_id), None)
        
        if not supplier:
            raise HTTPException(status_code=404, detail="Proveedor no encontrado")
        
        # Obtener pedidos de este proveedor
        orders = get_purchase_orders_cache()
        supplier_orders = [o for o in orders if o["IDSupplier"] == supplier_id]
        
        supplier_detail = {
            **supplier,
            "orders_count": len(supplier_orders),
            "total_purchased": sum(o["TotalAmount"] for o in supplier_orders)
        }
        
        return {
            "success": True,
            "data": supplier_detail
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching supplier detail: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener detalle de proveedor")


@router.get("/purchase_lines/attributes")
async def get_purchase_attributes() -> Dict[str, Any]:
    """
    Obtener valores únicos de atributos para filtros
    """
    try:
        articles = get_articles_cache()
        
        attribute1_values = sorted(set(a.get("Attribute1", "") for a in articles if a.get("Attribute1")))
        attribute2_values = sorted(set(a.get("Attribute2", "") for a in articles if a.get("Attribute2")))
        attribute3_values = sorted(set(a.get("Attribute3", "") for a in articles if a.get("Attribute3")))
        
        return {
            "success": True,
            "data": {
                "attribute1": attribute1_values,
                "attribute2": attribute2_values,
                "attribute3": attribute3_values
            }
        }
    except Exception as e:
        logger.error(f"Error fetching attributes: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener atributos")


@router.get("/purchase_lines")
async def get_purchase_lines(
    status: Optional[str] = Query(None, description="Filtrar por estado"),
    shipment_confirmed: Optional[bool] = Query(None, description="Filtrar por envío confirmado"),
    attribute1: Optional[str] = Query(None, description="Filtrar por Atributo 1"),
    attribute2: Optional[str] = Query(None, description="Filtrar por Atributo 2"),
    attribute3: Optional[str] = Query(None, description="Filtrar por Atributo 3")
) -> Dict[str, Any]:
    """
    Obtener todas las líneas de pedidos de compra (NO pedidos completos)
    """
    try:
        orders = get_purchase_orders_cache()
        all_lines = []
        
        # Generar líneas para cada pedido
        for order in orders:
            lines = generate_mock_purchase_order_lines(order["IDOrder"], get_articles_cache(), order.get("LineCount", 5))
            for line in lines:
                # Agregar info del pedido padre
                line["OrderDate"] = order["OrderDate"]
                line["DeliveryDate"] = order.get("DeliveryDate")
                line["SupplierName"] = order["SupplierName"]
                line["CodOrder"] = order["CodOrder"]
                all_lines.append(line)
        
        # Aplicar filtros
        filtered_lines = all_lines
        if status:
            filtered_lines = [l for l in filtered_lines if l["Status"] == status]
        if shipment_confirmed is not None:
            filtered_lines = [l for l in filtered_lines if l["ConfirmedShipment"] == shipment_confirmed]
        if attribute1:
            filtered_lines = [l for l in filtered_lines if l.get("Attribute1") == attribute1]
        if attribute2:
            filtered_lines = [l for l in filtered_lines if l.get("Attribute2") == attribute2]
        if attribute3:
            filtered_lines = [l for l in filtered_lines if l.get("Attribute3") == attribute3]
        
        # Calcular métricas
        total = len(filtered_lines)
        pending = len([l for l in filtered_lines if l["Status"] == "PENDING"])
        confirmed = len([l for l in filtered_lines if l["ConfirmedShipment"]])
        
        return {
            "success": True,
            "data": {
                "lines": filtered_lines,
                "total": total,
                "metrics": {
                    "total": total,
                    "pending": pending,
                    "confirmed_shipment": confirmed
                }
            }
        }
    except Exception as e:
        logger.error(f"Error fetching purchase lines: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al obtener líneas de compra")


@router.post("/purchases/upload_csv")
async def upload_purchases_csv(file: UploadFile = File(...)) -> Dict[str, Any]:
    """
    Cargar pedidos de compra desde CSV.
    Columnas: CodOrder, IDSupplier, IDArticle, Quantity, UnitPrice, DeliveryDate
    """
    try:
        if not file.filename.endswith('.csv'):
            raise HTTPException(status_code=400, detail="El archivo debe ser un CSV")
        
        contents = await file.read()
        
        # Intentar múltiples codificaciones comunes
        decoded = None
        for encoding in ['utf-8', 'latin-1', 'iso-8859-1', 'cp1252', 'utf-8-sig']:
            try:
                decoded = contents.decode(encoding)
                logger.info(f"CSV decodificado exitosamente con {encoding}")
                break
            except UnicodeDecodeError:
                continue
        
        if decoded is None:
            raise HTTPException(status_code=400, detail="No se pudo decodificar el archivo CSV. Intenta guardarlo como UTF-8")
        
        # Detectar delimitador automáticamente (coma o punto y coma)
        sniffer = csv.Sniffer()
        sample = decoded[:1024]
        try:
            delimiter = sniffer.sniff(sample).delimiter
            logger.info(f"Delimitador detectado: '{delimiter}'")
        except:
            delimiter = ','
        
        csv_reader = csv.DictReader(io.StringIO(decoded), delimiter=delimiter)
        
        required_columns = {'CodOrder', 'IDSupplier', 'IDArticle', 'Quantity', 'UnitPrice', 'DeliveryDate'}
        if not required_columns.issubset(set(csv_reader.fieldnames or [])):
            raise HTTPException(
                status_code=400,
                detail=f"El CSV debe contener las columnas: {', '.join(required_columns)}"
            )
        
        purchases_created = 0
        errors = []
        
        for idx, row in enumerate(csv_reader, start=2):
            try:
                # Manejar formato español (coma decimal)
                quantity_str = row['Quantity'].replace('.', '').replace(',', '.')
                price_str = row['UnitPrice'].replace('.', '').replace(',', '.')
                
                quantity = float(quantity_str)
                unit_price = float(price_str)
                delivery_date = datetime.strptime(row['DeliveryDate'], '%Y-%m-%d').date()
                
                purchase_id = f"PUR{uuid.uuid4().hex[:8].upper()}"
                
                # En producción aquí se insertaría en la base de datos
                logger.info(f"Compra creada: {purchase_id} - {row['CodOrder']}")
                purchases_created += 1
                
            except ValueError as e:
                errors.append(f"Línea {idx}: Error de formato - {str(e)}")
            except Exception as e:
                errors.append(f"Línea {idx}: {str(e)}")
        
        return {
            "success": True,
            "message": f"{purchases_created} pedidos de compra procesados correctamente",
            "data": {
                "purchases_created": purchases_created,
                "errors": errors,
                "total_rows": purchases_created + len(errors)
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error cargando CSV de compras: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error al procesar CSV: {str(e)}")

