import React, { useState, useEffect } from "react";
import axios from "axios";
import { ShoppingCart, TrendingUp, DollarSign, Package, Upload, Filter, X } from "lucide-react";
import SortableTable from "../components/SortableTable";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Compras = () => {
  const [orders, setOrders] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    fetchPurchaseOrders();
  }, [statusFilter]);

  const fetchPurchaseOrders = async () => {
    setLoading(true);
    try {
      let url = `${BACKEND_URL}/api/purchases`;
      if (statusFilter) url += `?status=${statusFilter}`;
      
      const response = await axios.get(url);
      setOrders(response.data.data.orders);
      setMetrics(response.data.data.metrics);
    } catch (error) {
      console.error("Error fetching purchase orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const config = {
      PENDING: { color: "bg-yellow-500/20 text-yellow-400", label: "Pendiente" },
      CONFIRMED: { color: "bg-blue-500/20 text-blue-400", label: "Confirmada" },
      PARTIAL: { color: "bg-orange-500/20 text-orange-400", label: "Parcial" },
      COMPLETED: { color: "bg-green-500/20 text-green-400", label: "Completada" },
      CANCELLED: { color: "bg-red-500/20 text-red-400", label: "Cancelada" }
    };
    const { color, label } = config[status] || config.PENDING;
    return <span className={`px-3 py-1 rounded-full text-xs font-medium ${color}`}>{label}</span>;
  };

  const columns = [
    {
      key: "CodOrder",
      label: "Nº Pedido",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-mono font-semibold text-blue-400">{value}</span>
    },
    {
      key: "SupplierName",
      label: "Proveedor",
      sortable: true,
      filterable: true,
      render: (value) => <span className="text-gray-300">{value}</span>
    },
    {
      key: "OrderDate",
      label: "Fecha Pedido",
      sortable: true,
      filterable: false,
      render: (value) => new Date(value).toLocaleDateString('es-ES')
    },
    {
      key: "DeliveryDate",
      label: "Fecha Entrega",
      sortable: true,
      filterable: false,
      render: (value) => value ? new Date(value).toLocaleDateString('es-ES') : '-'
    },
    {
      key: "TotalAmount",
      label: "Total",
      sortable: true,
      filterable: false,
      render: (value) => (
        <span className="font-semibold text-white">
          {new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value)}
        </span>
      )
    },
    {
      key: "LineCount",
      label: "Líneas",
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-400">{value}</span>
    },
    {
      key: "Status",
      label: "Estado",
      sortable: true,
      filterable: false,
      render: (value) => getStatusBadge(value)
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
        <div className="text-xl text-gray-400 animate-pulse">Cargando pedidos de compra...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold mb-2">Pedidos de Compra</h1>
          <p className="text-gray-400">Gestión de compras y proveedores</p>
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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <ShoppingCart className="text-blue-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.total || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Total Pedidos</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-900/30 to-gray-900 border border-yellow-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <TrendingUp className="text-yellow-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.by_status?.PENDING || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Pendientes</p>
        </div>

        <div className="bg-gradient-to-br from-blue-900/30 to-gray-900 border border-blue-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <Package className="text-blue-400" size={24} />
            <span className="text-2xl font-bold text-white">{metrics.by_status?.CONFIRMED || 0}</span>
          </div>
          <p className="text-gray-400 text-sm">Confirmadas</p>
        </div>

        <div className="bg-gradient-to-br from-green-900/30 to-gray-900 border border-green-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <DollarSign className="text-green-400" size={24} />
            <span className="text-2xl font-bold text-white">
              {new Intl.NumberFormat('es-ES', { notation: 'compact', compactDisplay: 'short' }).format(metrics.total_amount || 0)}€
            </span>
          </div>
          <p className="text-gray-400 text-sm">Total Importe</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-4">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="min-w-[200px]">
            <label className="block text-sm text-gray-400 mb-2">Filtrar por Estado</label>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Todos los estados</option>
                <option value="PENDING">Pendiente</option>
                <option value="CONFIRMED">Confirmada</option>
                <option value="PARTIAL">Parcial</option>
                <option value="COMPLETED">Completada</option>
                <option value="CANCELLED">Cancelada</option>
              </select>
            </div>
          </div>

          {statusFilter && (
            <div>
              <button
                onClick={() => setStatusFilter("")}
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
            <ShoppingCart size={48} className="mx-auto text-gray-600 mb-4" />
            <p className="text-gray-400 text-lg">No se encontraron pedidos de compra</p>
            <p className="text-gray-500 text-sm mt-2">Intenta cambiar los filtros o cargar datos</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Compras;
