import React, { useState, useEffect } from "react";
import axios from "axios";
import { Wrench, Calendar, Package, TrendingUp, Upload, Filter, X } from "lucide-react";
import SortableTable from "../components/SortableTable";
import FileUploadInfo from "../components/FileUploadInfo";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const OrdenesFabricacion = () => {
  const [orders, setOrders] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("active"); // Filtrar solo activas por defecto
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/get_data?collection=manufacturing_orders`);
      const moData = response.data.data || [];
      
      // Mapear datos de MongoDB a formato esperado
      const mappedOrders = moData.map(item => ({
        IDManufacturingOrder: item.idMO || item._id,
        CodManufacturingOrder: item.CodManufacturingOrder || item.idMO || item._id,
        IDArticle: item.IDArticle || item.idArticle,
        ArticleDescription: item.description || `Artículo ${item.IDArticle || item.idArticle}`,
        Quantity: parseFloat(item.Quantity || item.quantity || 0),
        Status: item.Status || item.status || "PLANNED",
        Priority: parseInt(item.Priority || item.priority || 5),
        PlannedStartDate: item.PlannedStartDate || item.startDate,
        PlannedEndDate: item.PlannedEndDate || item.endDate,
        Progress: item.Progress || 0,
        Lines: [{
          ProducedQuantity: parseFloat(item.ProducedQuantity || 0)
        }]
      }));
      
      setOrders(mappedOrders);
      
      // Calcular métricas
      const active = mappedOrders.filter(o => ['LAUNCHED', 'IN_PROGRESS'].includes(o.Status)).length;
      const completed = mappedOrders.filter(o => o.Status === 'COMPLETED').length;
      setMetrics({ total_orders: mappedOrders.length, active_orders: active, completed_orders: completed });
      
    } catch (error) {
      console.error("Error fetching manufacturing orders:", error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const config = {
      CREATED: { color: "bg-gray-500/20 text-gray-400", label: "Creada" },
      PLANNED: { color: "bg-blue-500/20 text-blue-400", label: "Planificada" },
      LAUNCHED: { color: "bg-cyan-500/20 text-cyan-400", label: "Lanzada" },
      IN_PROGRESS: { color: "bg-purple-500/20 text-purple-400", label: "En Progreso" },
      PAUSED: { color: "bg-yellow-500/20 text-yellow-400", label: "Pausada" },
      COMPLETED: { color: "bg-green-500/20 text-green-400", label: "Completada" },
      CLOSED: { color: "bg-green-700/20 text-green-300", label: "Cerrada" },
      CANCELLED: { color: "bg-red-500/20 text-red-400", label: "Cancelada" }
    };
    const { color, label } = config[status] || config.PLANNED;
    return <span className={`px-3 py-1 rounded-full text-xs font-medium ${color}`}>{label}</span>;
  };

  const getPriorityBadge = (priority) => {
    if (priority >= 8) {
      return <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-400">Alta ({priority})</span>;
    } else if (priority >= 5) {
      return <span className="px-3 py-1 rounded-full text-xs font-medium bg-yellow-500/20 text-yellow-400">Media ({priority})</span>;
    } else {
      return <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400">Baja ({priority})</span>;
    }
  };

  const columns = [
    {
      key: "CodManufacturingOrder",
      label: "Nº Orden",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-mono font-semibold text-blue-400">{value}</span>
    },
    {
      key: "IDArticle",
      label: "Artículo",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-mono text-sm">{value}</span>
    },
    {
      key: "ArticleDescription",
      label: "Descripción",
      sortable: true,
      filterable: true,
      render: (value) => <span className="text-gray-300">{value ? value.substring(0, 50) : ''}{value && value.length > 50 ? '...' : ''}</span>
    },
    {
      key: "Quantity",
      label: "Cantidad",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-semibold text-white">{value}</span>
    },
    {
      key: "ProducedQuantity",
      label: "Fabricada",
      sortable: true,
      filterable: true,
      render: (value, row) => {
        const produced = row.Lines?.[0]?.ProducedQuantity || 0;
        return <span className="text-green-400 font-semibold">{produced}</span>;
      }
    },
    {
      key: "PendingQuantity",
      label: "Pendiente",
      sortable: true,
      filterable: true,
      render: (value, row) => {
        const quantity = row.Quantity || 0;
        const produced = row.Lines?.[0]?.ProducedQuantity || 0;
        const pending = quantity - produced;
        return <span className="text-orange-400 font-semibold">{pending}</span>;
      }
    },
    {
      key: "Progress",
      label: "Progreso",
      sortable: true,
      filterable: true,
      render: (value) => (
        <div className="flex items-center gap-2">
          <div className="w-20 h-2 bg-gray-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-green-500" 
              style={{ width: `${value}%` }}
            ></div>
          </div>
          <span className="text-xs text-gray-400">{value}%</span>
        </div>
      )
    },
    {
      key: "PlannedStartDate",
      label: "F. Inicio",
      sortable: true,
      filterable: true,
      render: (value) => value ? new Date(value).toLocaleDateString('es-ES') : '-'
    },
    {
      key: "PlannedEndDate",
      label: "F. Fin",
      sortable: true,
      filterable: true,
      render: (value) => value ? new Date(value).toLocaleDateString('es-ES') : '-'
    },
    {
      key: "Priority",
      label: "Prioridad",
      sortable: true,
      filterable: true,
      render: (value) => getPriorityBadge(value)
    },
    {
      key: "Status",
      label: "Estado",
      sortable: true,
      filterable: true,
      render: (value) => getStatusBadge(value)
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
      const response = await axios.post(`${BACKEND_URL}/api/upload_csv?target_collection=manufacturing_orders`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const { inserted, collection } = response.data;
      alert(`✅ CSV cargado correctamente.\n${inserted} registros insertados en ${collection}.`);
      
      fetchOrders(); // Recargar datos
    } catch (error) {
      console.error("Error cargando CSV:", error);
      alert(error.response?.data?.detail || "Error al cargar el archivo CSV");
    }
    
    event.target.value = ''; // Reset input
  };

  const handleSearch = () => {
    fetchOrders();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">Cargando órdenes de fabricación...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold mb-2">Órdenes de Fabricación</h1>
          <p className="text-gray-400">Gestión y seguimiento de producción</p>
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
              { name: "CodManufacturingOrder", description: "Código de OF" },
              { name: "IDArticle", description: "ID del artículo a fabricar" },
              { name: "Quantity", description: "Cantidad a producir" },
              { name: "PlannedStartDate", description: "Inicio planificado (YYYY-MM-DD)" },
              { name: "PlannedEndDate", description: "Fin planificado (YYYY-MM-DD)" },
              { name: "Priority", description: "Prioridad (1-10)" }
            ]}
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <Wrench className="text-blue-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.total || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Total Órdenes</p>
        </div>

        <div className="bg-gradient-to-br from-purple-900/30 to-gray-900 border border-purple-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <TrendingUp className="text-purple-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.by_status?.IN_PROGRESS || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">En Progreso</p>
        </div>

        <div className="bg-gradient-to-br from-blue-900/30 to-gray-900 border border-blue-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <Calendar className="text-blue-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.by_status?.PLANNED || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Planificadas</p>
        </div>

        <div className="bg-gradient-to-br from-green-900/30 to-gray-900 border border-green-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <Package className="text-green-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.by_status?.COMPLETED || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Completadas</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm text-gray-400 mb-2">Buscar</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Código, artículo o descripción..."
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="min-w-[200px]">
            <label className="block text-sm font-semibold text-blue-400 mb-2">
              <Filter className="inline mr-1" size={14} />
              Columna: Estado (IDMOSituation)
            </label>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="active">Activas (Lanzada + Parc. Completada)</option>
                <option value="">Todos los estados</option>
                <option value="LAUNCHED">Lanzada</option>
                <option value="PAUSED">Parcialmente Completada</option>
                <option value="IN_PROGRESS">En Progreso</option>
                <option value="PLANNED">Planificada</option>
                <option value="COMPLETED">Completada</option>
              </select>
            </div>
          </div>

          {(statusFilter || searchTerm) && (
            <div className="flex items-end">
              <button
                onClick={() => {
                  setStatusFilter("");
                  setSearchTerm("");
                  fetchOrders();
                }}
                className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
              >
                <X size={18} />
                Limpiar Filtros
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl overflow-hidden">
        {orders.length > 0 ? (
          <SortableTable
            data={orders}
            columns={columns}
            itemsPerPage={15}
          />
        ) : (
          <div className="p-12 text-center">
            <Wrench size={48} className="mx-auto text-gray-600 mb-4" />
            <p className="text-gray-400 text-lg">No se encontraron órdenes de fabricación</p>
            <p className="text-gray-500 text-sm mt-2">Intenta cambiar los filtros o cargar datos</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrdenesFabricacion;
