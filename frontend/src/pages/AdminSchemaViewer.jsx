import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Database, Table, Link, Search, X, ArrowLeft, Maximize2 } from "lucide-react";
import SchemaVisualizer from "../components/SchemaVisualizer";

const AdminSchemaViewer = () => {
  const navigate = useNavigate();
  const [selectedTable, setSelectedTable] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Tablas principales del esquema RPS (simplificado)
  const tables = [
    {
      module: "CPR - Fabricación",
      name: "CPRManufacturingOrder",
      displayName: "Órdenes de Fabricación",
      columns: ["IDManufacturingOrder", "CodManufacturingOrder", "IDArticle", "IDStructure", "Quantity", "IDMOSituation", "PlannedStartDate", "PlannedEndDate"],
      relationships: ["CPRMOTask", "CPRMOMaterial", "CPRStructure", "STKArticle"]
    },
    {
      module: "CPR - Fabricación",
      name: "CPRMOTask",
      displayName: "Tareas de OF",
      columns: ["IDMOTask", "IDManufacturingOrder", "CodMOTask", "Description", "ExecutionTime", "Status"],
      relationships: ["CPRManufacturingOrder", "CPRMOMaterial"]
    },
    {
      module: "CPR - Fabricación",
      name: "CPRStructure",
      displayName: "Estructuras (BOM)",
      columns: ["IDStructure", "IDArticle", "Version", "Active", "Description"],
      relationships: ["STKArticle", "CPRTask", "CPRMaterial"]
    },
    {
      module: "PUR - Compras",
      name: "PUROrder",
      displayName: "Pedidos de Compra",
      columns: ["IDOrder", "CodOrder", "IDSupplier", "OrderDate", "DeliveryDate", "Status", "TotalAmount"],
      relationships: ["PUROrderLine", "PURSupplier"]
    },
    {
      module: "PUR - Compras",
      name: "PUROrderLine",
      displayName: "Líneas de Compra",
      columns: ["IDOrderLine", "IDOrder", "IDArticle", "Quantity", "UnitPrice", "QuantityReceived", "ConfirmedShipment"],
      relationships: ["PUROrder", "STKArticle"]
    },
    {
      module: "PUR - Compras",
      name: "PURSupplier",
      displayName: "Proveedores",
      columns: ["IDSupplier", "CodSupplier", "Name", "TaxID", "Email", "Active"],
      relationships: ["PUROrder"]
    },
    {
      module: "STK - Stock",
      name: "STKArticle",
      displayName: "Artículos",
      columns: ["IDArticle", "CodArticle", "Description", "ArticleType", "StandardCost", "MinimumStock", "Active"],
      relationships: ["STKStock", "CPRStructure", "PUROrderLine", "FACOrderLineSL"]
    },
    {
      module: "STK - Stock",
      name: "STKStock",
      displayName: "Balance de Stock",
      columns: ["IDStock", "IDArticle", "IDWarehouse", "Quantity", "ReservedQuantity", "AvailableQuantity"],
      relationships: ["STKArticle", "GENWarehouse"]
    },
    {
      module: "FAC - Ventas",
      name: "FACOrderSL",
      displayName: "Pedidos de Venta",
      columns: ["IDOrder", "CodOrder", "IDCustomer", "OrderDate", "DeliveryDate", "Status", "Priority"],
      relationships: ["FACOrderLineSL", "FACCustomer"]
    },
    {
      module: "FAC - Ventas",
      name: "FACOrderLineSL",
      displayName: "Líneas de Venta",
      columns: ["IDOrderLine", "IDOrder", "IDArticle", "Quantity", "Status", "Comment"],
      relationships: ["FACOrderSL", "STKArticle"]
    },
    {
      module: "GEN - General",
      name: "GENWarehouse",
      displayName: "Almacenes",
      columns: ["IDWarehouse", "CodWarehouse", "Description", "City", "Active"],
      relationships: ["STKStock"]
    }
  ];

  const modules = [...new Set(tables.map(t => t.module))];

  const filteredTables = tables.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.displayName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const groupedTables = modules.reduce((acc, module) => {
    acc[module] = filteredTables.filter(t => t.module === module);
    return acc;
  }, {});

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/admin")}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
              <Database className="text-[#64A70B]" size={36} />
              Esquema de Base de Datos
            </h1>
            <p className="text-gray-400">Visualización interactiva de tablas y relaciones - Arrastrable y ampliable</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Maximize2 size={16} />
          <span>Usa la rueda del ratón para zoom</span>
        </div>
      </div>

      {/* Interactive Schema Visualizer */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-4">
        <div className="flex items-center gap-3 mb-4">
          <Database className="text-[#64A70B]" size={24} />
          <h2 className="text-xl font-bold text-white">Visualización Interactiva del Esquema</h2>
        </div>
        <SchemaVisualizer />
      </div>

      {/* Detailed Table View */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-4">
        <div className="flex items-center gap-3 mb-4">
          <Table size={24} className="text-blue-400" />
          <h2 className="text-xl font-bold text-white">Vista Detallada de Tablas</h2>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar tabla por nombre..."
            className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
            >
              <X size={20} />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Tablas por Módulo */}
        <div className="lg:col-span-2 space-y-4">
          {modules.map((module) => {
            const moduleTables = groupedTables[module];
            if (moduleTables.length === 0) return null;

            return (
              <div key={module} className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-5">
                <h3 className="text-lg font-bold mb-4 text-blue-400">{module}</h3>
                <div className="space-y-2">
                  {moduleTables.map((table) => (
                    <button
                      key={table.name}
                      onClick={() => setSelectedTable(table)}
                      className={`w-full text-left p-3 rounded-lg transition-all flex items-center gap-3 ${
                        selectedTable?.name === table.name
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-700/50 hover:bg-gray-700 text-gray-300'
                      }`}
                    >
                      <Table size={18} />
                      <div className="flex-1">
                        <div className="font-semibold">{table.displayName}</div>
                        <div className="text-xs opacity-70">{table.name}</div>
                      </div>
                      {table.relationships.length > 0 && (
                        <span className="text-xs bg-gray-600/50 px-2 py-1 rounded">
                          {table.relationships.length} rel.
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Detalle de Tabla Seleccionada */}
        <div className="lg:col-span-1">
          {selectedTable ? (
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-5 sticky top-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white">{selectedTable.displayName}</h3>
                <button
                  onClick={() => setSelectedTable(null)}
                  className="text-gray-400 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mb-4">
                <span className="text-xs text-gray-400">Nombre Técnico</span>
                <p className="font-mono text-sm text-blue-400">{selectedTable.name}</p>
              </div>

              {/* Columnas */}
              <div className="mb-4">
                <h4 className="text-sm font-semibold text-gray-400 mb-2 flex items-center gap-2">
                  <Database size={16} />
                  Columnas ({selectedTable.columns.length})
                </h4>
                <div className="space-y-1 max-h-64 overflow-y-auto">
                  {selectedTable.columns.map((col, idx) => (
                    <div key={idx} className="text-sm bg-gray-700/30 px-3 py-2 rounded font-mono text-gray-300">
                      {col}
                    </div>
                  ))}
                </div>
              </div>

              {/* Relaciones */}
              {selectedTable.relationships.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-400 mb-2 flex items-center gap-2">
                    <Link size={16} />
                    Relaciones ({selectedTable.relationships.length})
                  </h4>
                  <div className="space-y-1">
                    {selectedTable.relationships.map((rel, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          const relTable = tables.find(t => t.name === rel);
                          if (relTable) setSelectedTable(relTable);
                        }}
                        className="w-full text-left text-sm bg-purple-900/30 hover:bg-purple-900/50 border border-purple-700/50 px-3 py-2 rounded transition-colors flex items-center gap-2"
                      >
                        <Link size={14} className="text-purple-400" />
                        <span className="font-mono text-purple-300">{rel}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-12 text-center sticky top-6">
              <Database size={48} className="mx-auto text-gray-600 mb-4" />
              <p className="text-gray-400">Selecciona una tabla para ver detalles</p>
              <p className="text-gray-500 text-sm mt-2">
                Haz clic en cualquier tabla para ver sus columnas y relaciones
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-900/30 to-gray-900 border border-blue-700/50 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">{tables.length}</div>
          <div className="text-sm text-gray-400">Tablas Totales</div>
        </div>
        <div className="bg-gradient-to-br from-purple-900/30 to-gray-900 border border-purple-700/50 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">{modules.length}</div>
          <div className="text-sm text-gray-400">Módulos</div>
        </div>
        <div className="bg-gradient-to-br from-green-900/30 to-gray-900 border border-green-700/50 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">
            {tables.reduce((sum, t) => sum + t.columns.length, 0)}
          </div>
          <div className="text-sm text-gray-400">Columnas Totales</div>
        </div>
        <div className="bg-gradient-to-br from-orange-900/30 to-gray-900 border border-orange-700/50 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">
            {tables.reduce((sum, t) => sum + t.relationships.length, 0)}
          </div>
          <div className="text-sm text-gray-400">Relaciones</div>
        </div>
      </div>
    </div>
  );
};

export default AdminSchemaViewer;
