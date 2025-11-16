from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, date

# Modelos para Compras (PUR)

class PUROrder(BaseModel):
    id_order: str = Field(default="", alias="IDOrder")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    cod_order: str = Field(..., alias="CodOrder")
    id_supplier: str = Field(..., alias="IDSupplier")
    order_date: date = Field(..., alias="OrderDate")
    delivery_date: Optional[date] = Field(None, alias="DeliveryDate")
    id_site: Optional[str] = Field(None, alias="IDSite")
    id_warehouse: Optional[str] = Field(None, alias="IDWarehouse")
    status: str = Field(default="PENDING", alias="Status")
    total_amount: float = Field(default=0.0, alias="TotalAmount")
    currency: str = Field(default="EUR", alias="Currency")
    notes: Optional[str] = Field(None, alias="Notes")
    id_shipping_agent: Optional[str] = Field(None, alias="IDShippingAgent")
    id_shipping_type: Optional[str] = Field(None, alias="IDShippingType")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "CodOrder": "PC00001",
                "IDSupplier": "PROV001",
                "OrderDate": "2024-01-15",
                "Status": "PENDING"
            }
        }

class PUROrderLine(BaseModel):
    id_order_line: str = Field(default="", alias="IDOrderLine")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_order: str = Field(..., alias="IDOrder")
    line_number: int = Field(..., alias="LineNumber")
    id_article: str = Field(..., alias="IDArticle")
    description: str = Field(..., alias="Description")
    quantity: float = Field(..., alias="Quantity")
    unit_price: float = Field(..., alias="UnitPrice")
    discount_percent: float = Field(default=0.0, alias="DiscountPercent")
    net_amount: float = Field(..., alias="NetAmount")
    tax_percent: float = Field(default=21.0, alias="TaxPercent")
    total_amount: float = Field(..., alias="TotalAmount")
    delivery_date: Optional[date] = Field(None, alias="DeliveryDate")
    quantity_received: float = Field(default=0.0, alias="QuantityReceived")
    quantity_pending: float = Field(..., alias="QuantityPending")
    status: str = Field(default="PENDING", alias="Status")
    confirmed_shipment: bool = Field(default=False, alias="ConfirmedShipment")
    shipment: Optional[str] = Field(None, alias="Shipment")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class PURSupplier(BaseModel):
    id_supplier: str = Field(default="", alias="IDSupplier")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    cod_supplier: str = Field(..., alias="CodSupplier")
    name: str = Field(..., alias="Name")
    trade_name: Optional[str] = Field(None, alias="TradeName")
    tax_id: str = Field(..., alias="TaxID")
    address: Optional[str] = Field(None, alias="Address")
    city: Optional[str] = Field(None, alias="City")
    postal_code: Optional[str] = Field(None, alias="PostalCode")
    province: Optional[str] = Field(None, alias="Province")
    country: str = Field(default="ES", alias="Country")
    phone: Optional[str] = Field(None, alias="Phone")
    email: Optional[str] = Field(None, alias="Email")
    contact_person: Optional[str] = Field(None, alias="ContactPerson")
    payment_method: Optional[str] = Field(None, alias="PaymentMethod")
    payment_terms: Optional[str] = Field(None, alias="PaymentTerms")
    active: bool = Field(default=True, alias="Active")
    notes: Optional[str] = Field(None, alias="Notes")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class PURDeliveryNote(BaseModel):
    id_delivery_note: str = Field(default="", alias="IDDeliveryNote")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    cod_delivery_note: str = Field(..., alias="CodDeliveryNote")
    id_order: Optional[str] = Field(None, alias="IDOrder")
    id_supplier: str = Field(..., alias="IDSupplier")
    delivery_date: date = Field(..., alias="DeliveryDate")
    reception_date: Optional[date] = Field(None, alias="ReceptionDate")
    id_warehouse: str = Field(..., alias="IDWarehouse")
    id_employee: Optional[str] = Field(None, alias="IDEmployee")
    status: str = Field(default="PENDING", alias="Status")
    total_amount: float = Field(default=0.0, alias="TotalAmount")
    notes: Optional[str] = Field(None, alias="Notes")
    id_shipping_agent: Optional[str] = Field(None, alias="IDShippingAgent")
    id_shipping_type: Optional[str] = Field(None, alias="IDShippingType")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class PURDeliveryNoteLine(BaseModel):
    id_delivery_note_line: str = Field(default="", alias="IDDeliveryNoteLine")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_delivery_note: str = Field(..., alias="IDDeliveryNote")
    line_number: int = Field(..., alias="LineNumber")
    id_order_line: Optional[str] = Field(None, alias="IDOrderLine")
    id_article: str = Field(..., alias="IDArticle")
    description: str = Field(..., alias="Description")
    quantity: float = Field(..., alias="Quantity")
    unit_price: float = Field(..., alias="UnitPrice")
    net_amount: float = Field(..., alias="NetAmount")
    status: str = Field(default="RECEIVED", alias="Status")
    location: Optional[str] = Field(None, alias="Location")
    batch_number: Optional[str] = Field(None, alias="BatchNumber")
    expiry_date: Optional[date] = Field(None, alias="ExpiryDate")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
