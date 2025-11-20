import React, { useState, useEffect } from "react";
import axios from "axios";
import { GitBranch, Upload, Filter, X, Package } from "lucide-react";
import SortableTable from "../components/SortableTable";
import FileUploadInfo from "../components/FileUploadInfo";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Estructuras = () => {
  const [structures, setStructures] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeOnlyFilter, setActiveOnlyFilter] = useState(false);
  const [selectedStructure, setSelectedStructure] = useState(null);
  const [structureComponents, setStructureComponents] = useState([]);
  const [loadingComponents, setLoadingComponents] = useState(false);

  useEffect(() => {
    fetchStructures();
  }, [activeOnlyFilter]);

  const fetchStructures = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/get_data?collection=bom_structure`);
      const bomData = response.data.data || [];
      
      // Agrupar por estructura padre
      const structuresMap = {};
      bomData.forEach(item => {
        const parentId = item.idParentArticle || item.IDParentArticle;
        if (!structuresMap[parentId]) {
          structuresMap[parentId] = {
            IDStructure: parentId,
            CodStructure: `BOM-${parentId}`,
            Description: `Estructura ${parentId}`,
            IDArticle: parentId,
            ArticleDescription: `Artículo ${parentId}`,
            ComponentCount: 0,
            IsActive: true
          };
        }
        structuresMap[parentId].ComponentCount++;
      });
      
      const structuresList = Object.values(structuresMap);
      setStructures(structuresList);
      setMetrics({ total: structuresList.length, active: structuresList.length });
      
    } catch (error) {
      console.error("Error fetching structures:", error);
      setStructures([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStructureComponents = async (structureId, articleCode) => {
    setLoadingComponents(true);
    setSelectedStructure({ id: structureId, code: articleCode });
    try {
      const response = await axios.get(`${BACKEND_URL}/api/structures/${structureId}/components`);
      setStructureComponents(response.data.data.components || []);
    } catch (error) {
      console.error("Error fetching structure components:", error);
      setStructureComponents([]);
    } finally {
      setLoadingComponents(false);
    }
  };

  const columns = [
    {
      key: "IDStructure",
      label: "ID Estructura",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-mono font-semibold text-blue-400">{value}</span>
    },
    {
      key: "IDArticle",
      label: "Código Artículo",
      sortable: true,
      filterable: true,
      render: (value, row) => (
        <button
          onClick={() => fetchStructureComponents(row.IDStructure, value)}
          className="font-mono text-sm text-[#64A70B] hover:text-[#7BC90D] hover:underline transition-colors"
        >
          {value}
        </button>
      )
    },
    {
      key: "Description",
      label: "Descripción",
      sortable: true,
      filterable: true,
      render: (value) => <span className="text-gray-300">{value}</span>
    },
    {
      key: "Version",
      label: "Versión",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-semibold text-cyan-400">{value || '-'}</span>
    },
    {
      key: "ComponentCount",
      label: "Componentes",
      sortable: true,
      filterable: true,
      render: (value) => <span className="text-gray-400">{value || '-'}</span>
    },
    {
      key: "IsActive",
      label: "Estado",
      sortable: true,
      filterable: true,
      render: (value) => (
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          value ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
        }`}>
          {value ? 'Activa' : 'Inactiva'}
        </span>
      )
    }
  ];

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.name.endsWith('.csv')) {
      alert("Por favor selecciona un archivo CSV");
      return;
    }
    
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const response = await axios.post(`${BACKEND_URL}/api/upload_csv?target_collection=bom_structure`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const { inserted, collection } = response.data;
      alert(`✅ CSV cargado correctamente.\n${inserted} registros insertados en ${collection}.`);
      
      fetchStructures(); // Recargar datos
    } catch (error) {
      console.error("Error cargando CSV:", error);
      alert(error.response?.data?.detail || "Error al cargar el archivo CSV");
    }
    
    event.target.value = ''; // Reset input
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">Cargando estructuras...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold mb-2">Estructuras de Productos (BOM)</h1>
          <p className="text-gray-400">Gestión de árboles de materiales y componentes</p>
        </div>
        
        <div>
          <label className="cursor-pointer">
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-4 py-2 rounded-lg transition-all">
              <Upload size={18} />
              <span className="font-medium">Cargar CSV/Excel</span>
            </div>
          </label>
          <FileUploadInfo 
            expectedColumns={[
              { name: "IDStructure", description: "ID de la estructura" },
              { name: "CodStructure", description: "Código de estructura" },
              { name: "IDArticle", description: "ID del artículo principal" },
              { name: "IDArticleComponent", description: "ID del componente" },
              { name: "Quantity", description: "Cantidad del componente" }
            ]}
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <GitBranch className="text-blue-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.total || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Total Estructuras</p>
        </div>

        <div className="bg-gradient-to-br from-green-900/30 to-gray-900 border border-green-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <Package className="text-green-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.active || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Activas</p>
        </div>

        <div className="bg-gradient-to-br from-gray-900/30 to-gray-900 border border-gray-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <Package className="text-gray-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.inactive || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Inactivas</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-4">
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={activeOnlyFilter}
              onChange={(e) => setActiveOnlyFilter(e.target.checked)}
              className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-blue-600 focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-gray-300">Solo estructuras activas</span>
          </label>

          {activeOnlyFilter && (
            <button
              onClick={() => setActiveOnlyFilter(false)}
              className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm"
            >
              <X size={16} />
              Limpiar Filtro
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl overflow-hidden">
        {structures.length > 0 ? (
          <SortableTable
            data={structures}
            columns={columns}
            itemsPerPage={15}
          />
        ) : (
          <div className="p-12 text-center">
            <GitBranch size={48} className="mx-auto text-gray-600 mb-4" />
            <p className="text-gray-400 text-lg">No se encontraron estructuras</p>
            <p className="text-gray-500 text-sm mt-2">Intenta cambiar los filtros o cargar datos</p>
          </div>
        )}
      </div>

      {/* Modal de Componentes */}
      {selectedStructure && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setSelectedStructure(null)}>
          <div className="glass-effect p-6 rounded-2xl max-w-4xl w-full max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <Package className="text-[#64A70B]" size={28} />
                <div>
                  <h3 className="text-2xl font-bold">Componentes de la Estructura</h3>
                  <p className="text-gray-400 text-sm">Código Artículo: <span className="font-mono text-[#64A70B]">{selectedStructure.code}</span></p>
                </div>
              </div>
              <button
                onClick={() => setSelectedStructure(null)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {loadingComponents ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#64A70B] mx-auto"></div>
                <p className="text-gray-400 mt-4">Cargando componentes...</p>
              </div>
            ) : structureComponents.length > 0 ? (
              <div className="space-y-4">
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">Total de Componentes:</span>
                    <span className="text-2xl font-bold text-blue-400">{structureComponents.length}</span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left py-3 px-4 text-gray-400 font-medium">Código</th>
                        <th className="text-left py-3 px-4 text-gray-400 font-medium">Descripción</th>
                        <th className="text-center py-3 px-4 text-gray-400 font-medium">Cantidad</th>
                        <th className="text-center py-3 px-4 text-gray-400 font-medium">Unidad</th>
                        <th className="text-center py-3 px-4 text-gray-400 font-medium">Stock</th>
                        <th className="text-center py-3 px-4 text-gray-400 font-medium">Lead Time</th>
                        <th className="text-center py-3 px-4 text-gray-400 font-medium">Crítico</th>
                      </tr>
                    </thead>
                    <tbody>
                      {structureComponents.map((comp, index) => (
                        <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/50">
                          <td className="py-3 px-4 font-mono text-sm text-blue-400">{comp.code_article}</td>
                          <td className="py-3 px-4 text-sm text-gray-300">{comp.description}</td>
                          <td className="py-3 px-4 text-center font-semibold text-white">{comp.quantity}</td>
                          <td className="py-3 px-4 text-center text-gray-400 text-sm">{comp.unit}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`font-semibold ${comp.stock_available > 100 ? 'text-green-400' : comp.stock_available > 50 ? 'text-orange-400' : 'text-red-400'}`}>
                              {comp.stock_available}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center text-gray-400 text-sm">{comp.lead_time_days} días</td>
                          <td className="py-3 px-4 text-center">
                            {comp.is_critical ? (
                              <span className="px-2 py-1 rounded-full text-xs bg-red-500/20 text-red-400 font-semibold">CRÍTICO</span>
                            ) : (
                              <span className="px-2 py-1 rounded-full text-xs bg-gray-500/20 text-gray-400">Normal</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end mt-4">
                  <button
                    onClick={() => setSelectedStructure(null)}
                    className="bg-gradient-to-r from-[#003E51] to-[#64A70B] hover:opacity-90 text-white px-6 py-2 rounded-lg transition-opacity"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <Package size={48} className="mx-auto mb-4 text-gray-600" />
                <p>No hay componentes para esta estructura</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Estructuras;