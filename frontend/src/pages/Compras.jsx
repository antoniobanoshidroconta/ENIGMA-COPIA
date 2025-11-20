import React, { useState, useEffect } from "react";
import axios from "axios";
import { ShoppingCart, TrendingUp, Package, Upload, Filter, X, CheckCircle, Clock } from "lucide-react";
import SortableTable from "../components/SortableTable";
import FileUploadInfo from "../components/FileUploadInfo";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Compras = () => {
  const [lines, setLines] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [shipmentFilter, setShipmentFilter] = useState("");
  const [attribute1Filter, setAttribute1Filter] = useState("");
  const [attribute2Filter, setAttribute2Filter] = useState("");
  const [attribute3Filter, setAttribute3Filter] = useState("");
  const [attributes, setAttributes] = useState({ attribute1: [], attribute2: [], attribute3: [] });

  useEffect(() => {
    fetchAttributes();
  }, []);

  useEffect(() => {
    fetchPurchaseLines();
  }, [statusFilter, shipmentFilter, attribute1Filter, attribute2Filter, attribute3Filter]);

  const fetchAttributes = async () => {
    try {
      // Obtener todos los artículos de MongoDB para extraer atributos únicos
      const response = await axios.get(`${BACKEND_URL}/api/get_data?collection=articles`);
      const articles = response.data.data || [];
      
      // Extraer valores únicos de cada atributo
      const attr1 = [...new Set(articles.map(a => a.Attribute1 || a.attribute1).filter(Boolean))].sort();
      const attr2 = [...new Set(articles.map(a => a.Attribute2 || a.attribute2).filter(Boolean))].sort();
      const attr3 = [...new Set(articles.map(a => a.Attribute3 || a.attribute3).filter(Boolean))].sort();
      
      setAttributes({
        attribute1: attr1,
        attribute2: attr2,
        attribute3: attr3
      });
    } catch (error) {
      console.error("Error fetching attributes:", error);
      setAttributes({ attribute1: [], attribute2: [], attribute3: [] });
    }
  };

  const fetchPurchaseLines = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/get_data?collection=purchase_orders`);
      const purchaseData = response.data.data || [];
      
      // Mapear datos de MongoDB a formato esperado
      const mappedLines = purchaseData.map(item => ({
        CodOrder: item.CodOrder || item.Pedido || item.codOrder || 'N/A',
        LineNumber: item.LineNumber || item.NumLinea || 1,
        OrderDate: item.OrderDate || item.FechaPedido || item.orderDate || '',
        ReceptionDate: item.ReceptionDate || item.FechaRecepcion || item.receptionDate || '',
        IDOrderLine: item.idPOLine || item._id,
        IDArticle: item.IDArticle || item.Articulo || item.idArticle || 'N/A',
        ArticleDescription: item.ArticleDescription || item.DescripcionArticulo || item.description || `Artículo ${item.IDArticle || item.idArticle}`,
        Quantity: parseFloat(item.Quantity || item.Cantidad || item.quantity || 0),
        QuantityReceived: parseFloat(item.QuantityReceived || item.CantidadRecibida || item.quantityReceived || 0),
        QuantityPending: parseFloat(item.Quantity || item.Cantidad || item.quantity || 0) - parseFloat(item.QuantityReceived || item.CantidadRecibida || item.quantityReceived || 0),
        UnitPrice: parseFloat(item.UnitPrice || item.unitPrice || 0),
        TotalAmount: parseFloat(item.Quantity || item.Cantidad || item.quantity || 0) * parseFloat(item.UnitPrice || item.unitPrice || 0),
        DeliveryDate: item.DeliveryDate || item.FechaRecepcion || item.deliveryDate || '',
        ConfirmedShipment: item.ConfirmedShipment || item.EnvioConfirmado === 'Confirmado' || false,
        Status: item.Status || item.status || "PENDING",
        SupplierName: item.SupplierName || item.DescripcionProveedor || item.supplierName || "Proveedor",
        Attribute1: item.Attribute1 || "",
        Attribute2: item.Attribute2 || "",
        Attribute3: item.Attribute3 || ""
      }));
      
      setLines(mappedLines);
      
      // Calcular métricas
      const total = mappedLines.reduce((sum, l) => sum + l.TotalAmount, 0);
      const pending = mappedLines.filter(l => l.Status !== 'COMPLETED').length;
      setMetrics({ total_amount: total, pending_lines: pending, total_lines: mappedLines.length });
      
    } catch (error) {
      console.error("Error fetching purchase lines:", error);
      setLines([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const config = {
      PENDING: { color: "bg-yellow-500/20 text-yellow-400", label: "Pendiente" },
      PARTIAL: { color: "bg-orange-500/20 text-orange-400", label: "Parcial" },
      COMPLETED: { color: "bg-green-500/20 text-green-400", label: "Completada" }
    };
    const { color, label } = config[status] || config.PENDING;
    return <span className={`px-3 py-1 rounded-full text-xs font-medium ${color}`}>{label}</span>;
  };

  const getShipmentBadge = (confirmed) => {
    if (confirmed) {
      return (
        <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
          <CheckCircle size={14} />
          Confirmado
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-gray-500/20 text-gray-400">
        <Clock size={14} />
        Pendiente
      </span>
    );
  };

  const columns = [
    {
      key: "CodOrder",
      label: "Nº Pedido",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-mono text-sm text-blue-400">{value}</span>
    },
    {
      key: "LineNumber",
      label: "Línea",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-semibold text-white">{value}</span>
    },
    {
      key: "OrderDate",
      label: "Fecha Pedido",
      sortable: true,
      filterable: true,
      render: (value) => value ? new Date(value).toLocaleDateString('es-ES') : '-'
    },
    {
      key: "ReceptionDate",
      label: "Fecha Recepción",
      sortable: true,
      filterable: true,
      render: (value) => value ? new Date(value).toLocaleDateString('es-ES') : '-'
    },
    {
      key: "SupplierName",
      label: "Proveedor",
      sortable: true,
      filterable: true,
      render: (value) => <span className="text-gray-300">{value}</span>
    },
    {
      key: "IDArticle",
      label: "Código Art.",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-mono text-sm text-cyan-400">{value}</span>
    },
    {
      key: "ArticleDescription",
      label: "Descripción",
      sortable: true,
      filterable: true,
      render: (value) => <span className="text-gray-300">{value.substring(0, 30)}{value.length > 30 ? '...' : ''}</span>
    },
    {
      key: "Quantity",
      label: "Cantidad",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-semibold text-white">{value}</span>
    },
    {
      key: "QuantityReceived",
      label: "Recibido",
      sortable: true,
      filterable: true,
      render: (value) => <span className="text-green-400">{value}</span>
    },
    {
      key: "QuantityPending",
      label: "Pendiente",
      sortable: true,
      filterable: true,
      render: (value) => <span className="text-orange-400">{value}</span>
    },
    {
      key: "DeliveryDate",
      label: "F. Entrega",
      sortable: true,
      filterable: true,
      render: (value) => value ? new Date(value).toLocaleDateString('es-ES') : '-'
    },
    {
      key: "ConfirmedShipment",
      label: "Envío Confirmado",
      sortable: true,
      filterable: true,
      render: (value) => getShipmentBadge(value)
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
      const response = await axios.post(`${BACKEND_URL}/api/upload_csv?target_collection=purchase_orders`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const { inserted, collection } = response.data;
      alert(`✅ CSV cargado correctamente.\n${inserted} registros insertados en ${collection}.`);
      
      fetchPurchaseLines(); // Recargar datos
    } catch (error) {
      console.error("Error cargando CSV:", error);
      alert(error.response?.data?.detail || "Error al cargar el archivo CSV");
    }
    
    event.target.value = ''; // Reset input
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">Cargando líneas de compra...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold mb-2">Líneas de Compra</h1>
          <p className="text-gray-400">Gestión de líneas individuales de pedidos</p>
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
              { name: "Pedido (o CodOrder)", description: "Código del pedido" },
              { name: "Fecha Pedido (OrderDate)", description: "Fecha del pedido" },
              { name: "Fecha de Recepción (ReceptionDate)", description: "Fecha recepción" },
              { name: "Artículo (IDArticle)", description: "Código artículo" },
              { name: "Descripción Artículo", description: "Descripción" },
              { name: "Cantidad", description: "Cantidad pedida" },
              { name: "Cantidad Recibida", description: "Cantidad ya recibida" },
              { name: "Descripción del Proveedor (SupplierName)", description: "Nombre proveedor" },
              { name: "Envío Confirmado (ConfirmedShipment)", description: "'Confirmado' o vacío" }
            ]}
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <ShoppingCart className="text-blue-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.total || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Total Líneas</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-900/30 to-gray-900 border border-yellow-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <TrendingUp className="text-yellow-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.pending || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Pendientes</p>
        </div>

        <div className="bg-gradient-to-br from-green-900/30 to-gray-900 border border-green-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <CheckCircle className="text-green-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.confirmed_shipment || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Envío Confirmado</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-4">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="min-w-[200px]">
            <label className="block text-sm font-semibold text-blue-400 mb-2">
              <Filter className="inline mr-1" size={14} />
              Columna: Estado (Status)
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Todos los estados</option>
              <option value="PENDING">Pendiente</option>
              <option value="PARTIAL">Parcial</option>
              <option value="COMPLETED">Completada</option>
            </select>
          </div>

          <div className="min-w-[200px]">
            <label className="block text-sm font-semibold text-blue-400 mb-2">
              <Filter className="inline mr-1" size={14} />
              Columna: Envío Confirmado
            </label>
            <select
              value={shipmentFilter}
              onChange={(e) => setShipmentFilter(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Todos</option>
              <option value="true">Confirmado</option>
              <option value="false">No Confirmado</option>
            </select>
          </div>

          <div className="min-w-[200px]">
            <label className="block text-sm font-semibold text-purple-400 mb-2">
              <Filter className="inline mr-1" size={14} />
              Atributo 1
            </label>
            <select
              value={attribute1Filter}
              onChange={(e) => setAttribute1Filter(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Todos</option>
              {attributes.attribute1.map((attr) => (
                <option key={attr} value={attr}>{attr}</option>
              ))}
            </select>
          </div>

          <div className="min-w-[200px]">
            <label className="block text-sm font-semibold text-purple-400 mb-2">
              <Filter className="inline mr-1" size={14} />
              Atributo 2
            </label>
            <select
              value={attribute2Filter}
              onChange={(e) => setAttribute2Filter(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Todos</option>
              {attributes.attribute2.map((attr) => (
                <option key={attr} value={attr}>{attr}</option>
              ))}
            </select>
          </div>

          <div className="min-w-[200px]">
            <label className="block text-sm font-semibold text-purple-400 mb-2">
              <Filter className="inline mr-1" size={14} />
              Atributo 3
            </label>
            <select
              value={attribute3Filter}
              onChange={(e) => setAttribute3Filter(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Todos</option>
              {attributes.attribute3.map((attr) => (
                <option key={attr} value={attr}>{attr}</option>
              ))}
            </select>
          </div>

          {(statusFilter || shipmentFilter || attribute1Filter || attribute2Filter || attribute3Filter) && (
            <div>
              <button
                onClick={() => {
                  setStatusFilter("");
                  setShipmentFilter("");
                  setAttribute1Filter("");
                  setAttribute2Filter("");
                  setAttribute3Filter("");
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
        {lines.length > 0 ? (
          <SortableTable
            data={lines}
            columns={columns}
            itemsPerPage={20}
          />
        ) : (
          <div className="p-12 text-center">
            <Package size={48} className="mx-auto text-gray-600 mb-4" />
            <p className="text-gray-400 text-lg">No se encontraron líneas de compra</p>
            <p className="text-gray-500 text-sm mt-2">Intenta cambiar los filtros o cargar datos</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Compras;
