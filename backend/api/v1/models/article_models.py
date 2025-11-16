from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, date

# Modelos para Artículos y Stock (STK)

class STKArticle(BaseModel):
    id_article: str = Field(default="", alias="IDArticle")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    cod_article: str = Field(..., alias="CodArticle")
    description: str = Field(..., alias="Description")
    technical_description: Optional[str] = Field(None, alias="TechnicalDescription")
    article_type: str = Field(default="PRODUCT", alias="ArticleType")
    id_measure_unit: str = Field(default="UNI", alias="IDMeasureUnit")
    weight: Optional[float] = Field(None, alias="Weight")
    volume: Optional[float] = Field(None, alias="Volume")
    standard_cost: float = Field(default=0.0, alias="StandardCost")
    average_cost: float = Field(default=0.0, alias="AverageCost")
    last_cost: float = Field(default=0.0, alias="LastCost")
    sale_price: float = Field(default=0.0, alias="SalePrice")
    id_supplier_default: Optional[str] = Field(None, alias="IDSupplierDefault")
    lead_time_days: int = Field(default=0, alias="LeadTimeDays")
    minimum_stock: float = Field(default=0.0, alias="MinimumStock")
    maximum_stock: Optional[float] = Field(None, alias="MaximumStock")
    reorder_point: Optional[float] = Field(None, alias="ReorderPoint")
    active: bool = Field(default=True, alias="Active")
    availability_days: Optional[int] = Field(None, alias="AvailabilityDays")
    notes: Optional[str] = Field(None, alias="Notes")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "CodArticle": "ART001",
                "Description": "Válvula DN50 PN16",
                "ArticleType": "PRODUCT",
                "SalePrice": 150.00
            }
        }

class STKStock(BaseModel):
    id_stock: str = Field(default="", alias="IDStock")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_article: str = Field(..., alias="IDArticle")
    id_warehouse: str = Field(..., alias="IDWarehouse")
    quantity: float = Field(default=0.0, alias="Quantity")
    reserved_quantity: float = Field(default=0.0, alias="ReservedQuantity")
    available_quantity: float = Field(default=0.0, alias="AvailableQuantity")
    minimum_stock: float = Field(default=0.0, alias="MinimumStock")
    maximum_stock: Optional[float] = Field(None, alias="MaximumStock")
    reorder_point: Optional[float] = Field(None, alias="ReorderPoint")
    location: Optional[str] = Field(None, alias="Location")
    last_movement_date: Optional[datetime] = Field(None, alias="LastMovementDate")
    average_cost: float = Field(default=0.0, alias="AverageCost")
    total_value: float = Field(default=0.0, alias="TotalValue")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class STKWarehouseMovement(BaseModel):
    id_warehouse_movement: str = Field(default="", alias="IDWarehouseMovement")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_article: str = Field(..., alias="IDArticle")
    id_warehouse: str = Field(..., alias="IDWarehouse")
    movement_type: str = Field(..., alias="MovementType")
    movement_date: datetime = Field(..., alias="MovementDate")
    quantity: float = Field(..., alias="Quantity")
    unit_cost: float = Field(default=0.0, alias="UnitCost")
    total_cost: float = Field(default=0.0, alias="TotalCost")
    reference_document: Optional[str] = Field(None, alias="ReferenceDocument")
    reference_id: Optional[str] = Field(None, alias="ReferenceID")
    location: Optional[str] = Field(None, alias="Location")
    batch_number: Optional[str] = Field(None, alias="BatchNumber")
    expiry_date: Optional[date] = Field(None, alias="ExpiryDate")
    notes: Optional[str] = Field(None, alias="Notes")
    icmo: Optional[float] = Field(None, alias="ICMO")
    icmat: Optional[float] = Field(None, alias="ICMAT")
    vap: Optional[float] = Field(None, alias="VAP")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class GENWarehouse(BaseModel):
    id_warehouse: str = Field(default="", alias="IDWarehouse")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    cod_warehouse: str = Field(..., alias="CodWarehouse")
    description: str = Field(..., alias="Description")
    address: Optional[str] = Field(None, alias="Address")
    city: Optional[str] = Field(None, alias="City")
    postal_code: Optional[str] = Field(None, alias="PostalCode")
    province: Optional[str] = Field(None, alias="Province")
    country: str = Field(default="ES", alias="Country")
    warehouse_type: str = Field(default="MAIN", alias="WarehouseType")
    active: bool = Field(default=True, alias="Active")
    notes: Optional[str] = Field(None, alias="Notes")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class STKAttributeA1(BaseModel):
    id_attribute: str = Field(default="", alias="IDAttribute")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_article: str = Field(..., alias="IDArticle")
    attribute_code: str = Field(..., alias="AttributeCode")
    attribute_value: str = Field(..., alias="AttributeValue")
    description: Optional[str] = Field(None, alias="Description")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class STKAttributeA2(BaseModel):
    id_attribute: str = Field(default="", alias="IDAttribute")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_article: str = Field(..., alias="IDArticle")
    attribute_code: str = Field(..., alias="AttributeCode")
    attribute_value: str = Field(..., alias="AttributeValue")
    description: Optional[str] = Field(None, alias="Description")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class STKAttributeA3(BaseModel):
    id_attribute: str = Field(default="", alias="IDAttribute")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_article: str = Field(..., alias="IDArticle")
    attribute_code: str = Field(..., alias="AttributeCode")
    attribute_value: str = Field(..., alias="AttributeValue")
    description: Optional[str] = Field(None, alias="Description")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
