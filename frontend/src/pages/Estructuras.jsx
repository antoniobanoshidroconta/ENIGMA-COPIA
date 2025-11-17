import React, { useState, useEffect } from "react";
import axios from "axios";
import { GitBranch, Upload, Filter, X, Package } from "lucide-react";
import SortableTable from "../components/SortableTable";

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
      let url = `${BACKEND_URL}/api/structures`;
      if (activeOnlyFilter) url += `?active_only=true`;
      
      const response = await axios.get(url);
      setStructures(response.data.data.structures);
      setMetrics(response.data.data.metrics);
    } catch (error) {
      console.error("Error fetching structures:", error);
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
      filterable: false,
      render: (value) => <span className="font-semibold text-cyan-400">{value}</span>
    },
    {
      key: "ComponentCount",
      label: "Componentes",
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-400">{value || '-'}</span>
    },
    {
      key: "Active",
      label: "Estado",
      sortable: true,
      filterable: false,
      render: (value) => (
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          value ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
        }`}>
          {value ? 'Activa' : 'Inactiva'}
        </span>
      )
    }
  ];

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      console.log("Archivo seleccionado:", file.name);
      alert("Funcionalidad de carga CSV pendiente de implementación. Preparado para SQL.");
    }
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
    </div>
  );
};

export default Estructuras;