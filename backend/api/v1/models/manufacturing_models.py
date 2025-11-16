from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, date

# Modelos para Órdenes de Fabricación (CPR)

class CPRManufacturingOrder(BaseModel):
    id_manufacturing_order: str = Field(default="", alias="IDManufacturingOrder")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    cod_manufacturing_order: str = Field(..., alias="CodManufacturingOrder")
    id_article: str = Field(..., alias="IDArticle")
    id_structure: Optional[str] = Field(None, alias="IDStructure")
    description: str = Field(..., alias="Description")
    quantity: float = Field(..., alias="Quantity")
    id_warehouse: Optional[str] = Field(None, alias="IDWareHouse")
    planned_start_date: Optional[date] = Field(None, alias="PlannedStartDate")
    planned_end_date: Optional[date] = Field(None, alias="PlannedEndDate")
    real_end_date: Optional[date] = Field(None, alias="RealEndDate")
    priority: int = Field(default=5, alias="Priority")
    id_mo_situation: str = Field(..., alias="IDMOSituation")
    notes: Optional[str] = Field(None, alias="Notes")
    id_site: Optional[str] = Field(None, alias="IDSite")
    historic: bool = Field(default=False, alias="Historic")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "CodManufacturingOrder": "OF00001",
                "IDArticle": "ART001",
                "Description": "Fabricación Válvula DN50",
                "Quantity": 100,
                "Priority": 5,
                "IDMOSituation": "LAUNCHED"
            }
        }

class CPRMOTask(BaseModel):
    id_mo_task: str = Field(default="", alias="IDMOTask")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_manufacturing_order: str = Field(..., alias="IDManufacturingOrder")
    cod_mo_task: str = Field(..., alias="CodMOTask")
    description: str = Field(..., alias="Description")
    order: int = Field(..., alias="Order")
    preparation_time: Optional[float] = Field(None, alias="PreparationTime")
    execution_time: Optional[float] = Field(None, alias="ExecutionTime")
    repetition_time: Optional[float] = Field(None, alias="RepetitionTime")
    time_unit: str = Field(default="HOURS", alias="TimeUnit")
    product_entry: bool = Field(default=False, alias="ProductEntry")
    material_exit: bool = Field(default=False, alias="MaterialExit")
    task_type: str = Field(default="NORMAL", alias="TaskType")
    planned_start_date: Optional[date] = Field(None, alias="PlannedStartDate")
    planned_end_date: Optional[date] = Field(None, alias="PlannedEndDate")
    percent_progress: float = Field(default=0.0, alias="PercentProgress")
    status: str = Field(default="PENDING", alias="Status")
    notes: Optional[str] = Field(None, alias="Notes")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class CPRMOMaterial(BaseModel):
    id_mo_material: str = Field(default="", alias="IDMOMaterial")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_mo_task: str = Field(..., alias="IDMOTask")
    cod_mo_material: str = Field(..., alias="CodMOMaterial")
    id_article: str = Field(..., alias="IDArticle")
    description: str = Field(..., alias="Description")
    quantity: float = Field(..., alias="Quantity")
    alternative: bool = Field(default=False, alias="Alternative")
    id_warehouse: Optional[str] = Field(None, alias="IDWareHouse")
    make_automatic_output: bool = Field(default=False, alias="MakeAutomaticOutput")
    fixed_quantity: bool = Field(default=False, alias="FixedQuantity")
    article_type: str = Field(default="MATERIAL", alias="ArticleType")
    material_type: str = Field(default="COMPONENT", alias="MaterialType")
    critical: bool = Field(default=False, alias="Critical")
    order: int = Field(default=1, alias="Order")
    status: str = Field(default="PENDING", alias="Status")
    quantity_imputed: float = Field(default=0.0, alias="QuantityImputed")
    completed: bool = Field(default=False, alias="Completed")
    notes: Optional[str] = Field(None, alias="Notes")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class CPRStructure(BaseModel):
    id_structure: str = Field(default="", alias="IDStructure")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_article: str = Field(..., alias="IDArticle")
    version: str = Field(..., alias="Version")
    active: bool = Field(default=True, alias="Active")
    date_from: Optional[date] = Field(None, alias="DateFrom")
    description: str = Field(..., alias="Description")
    time_unit_default: str = Field(default="HOURS", alias="TimeUnitDefault")
    id_structure_type: Optional[str] = Field(None, alias="IDStructureType")
    notes: Optional[str] = Field(None, alias="Notes")
    id_warehouse: Optional[str] = Field(None, alias="IDWareHouse")
    automatic_codification: bool = Field(default=False, alias="AutomaticCodification")
    id_site: Optional[str] = Field(None, alias="IDSite")
    quantity_base_formula: Optional[float] = Field(None, alias="QuantityBaseFormula")
    planning_direction: str = Field(default="BACKWARD", alias="PlanningDirection")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class CPRMaterial(BaseModel):
    id_material: str = Field(default="", alias="IDMaterial")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_task: str = Field(..., alias="IDTask")
    cod_material: str = Field(..., alias="CodMaterial")
    id_article: str = Field(..., alias="IDArticle")
    description: str = Field(..., alias="Description")
    quantity: float = Field(..., alias="Quantity")
    notes: Optional[str] = Field(None, alias="Notes")
    use_alternative_articles: bool = Field(default=False, alias="UseAlternativeArticles")
    content_lot: Optional[float] = Field(None, alias="ContentLot")
    order: int = Field(default=1, alias="Order")
    id_warehouse: Optional[str] = Field(None, alias="IDWareHouse")
    make_automatic_output: bool = Field(default=False, alias="MakeAutomaticOutput")
    quantity_type: str = Field(default="FIXED", alias="QuantityType")
    material_type: str = Field(default="COMPONENT", alias="MaterialType")
    quantity_percent: Optional[float] = Field(None, alias="QuantityPercent")
    critical: bool = Field(default=False, alias="Critical")
    manual_consumption: bool = Field(default=False, alias="ManualConsumption")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class CPRTask(BaseModel):
    id_task: str = Field(default="", alias="IDTask")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    id_structure: str = Field(..., alias="IDStructure")
    cod_task: str = Field(..., alias="CodTask")
    description: str = Field(..., alias="Description")
    notes: Optional[str] = Field(None, alias="Notes")
    order: int = Field(..., alias="Order")
    execution_time: Optional[float] = Field(None, alias="ExecutionTime")
    time_unit: str = Field(default="HOURS", alias="TimeUnit")
    product_entry: bool = Field(default=False, alias="ProductEntry")
    material_exit: bool = Field(default=False, alias="MaterialExit")
    allow_fraccionate: bool = Field(default=False, alias="AllowFraccionate")
    minimum_fraction: Optional[int] = Field(None, alias="MinimumFraction")
    preparation_time: Optional[float] = Field(None, alias="PreparationTime")
    task_type: str = Field(default="NORMAL", alias="TaskType")
    repetition_time: Optional[float] = Field(None, alias="RepetitionTime")
    repetition_lot: Optional[float] = Field(None, alias="RepetitionLot")
    execution_lot: Optional[float] = Field(None, alias="ExecutionLot")
    external: bool = Field(default=False, alias="External")
    series_required: bool = Field(default=False, alias="SeriesRequired")
    without_timetable: bool = Field(default=False, alias="WithoutTimetable")
    manual_planning: bool = Field(default=False, alias="ManualPlanning")
    work_units: Optional[float] = Field(None, alias="WorkUnits")
    print_labels: bool = Field(default=False, alias="PrintLabels")
    lots_order: bool = Field(default=False, alias="LotsOrder")
    auto_execution_imputation: bool = Field(default=False, alias="AutoExecutionImputation")
    grouped_manufacturing: bool = Field(default=False, alias="GroupedManufacturing")
    adjust_task_to_day: bool = Field(default=False, alias="AdjustTaskToDay")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True

class ManufacturingOrderSituation(BaseModel):
    id_situation: str = Field(default="", alias="IDManufacturingOrderSituation")
    cod_company: str = Field(default="HIDROCONTA", alias="CodCompany")
    cod_situation: str = Field(..., alias="CodSituation")
    description: str = Field(..., alias="Description")
    situation_type: str = Field(..., alias="SituationType")
    allow_imputations: bool = Field(default=True, alias="AllowImputations")
    allow_imputations_cost: bool = Field(default=True, alias="AllowImputationsCost")
    allow_imputations_material: bool = Field(default=True, alias="AllowImputationsMaterial")
    allow_material_preparation: bool = Field(default=True, alias="AllowMaterialPreparation")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
