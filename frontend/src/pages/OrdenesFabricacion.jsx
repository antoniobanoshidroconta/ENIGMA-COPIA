import React, { useState, useEffect } from "react";
import axios from "axios";
import { Factory, Calendar, Package, TrendingUp, ChevronDown, ChevronUp, Search, Upload, Filter } from "lucide-react";
import SortableTable from "../components/SortableTable";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const OrdenesFabricacion = () => {
  const [orders, setOrders] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      let url = `${BACKEND_URL}/api/manufacturing_orders`;
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (params.toString()) url += `?${params.toString()}`;
      
      const response = await axios.get(url);
      setOrders(response.data.data.orders);
      setMetrics(response.data.data.metrics);
    } catch (error) {
      console.error("Error fetching manufacturing orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const config = {
      PLANNED: { color: "bg-blue-500/20 text-blue-400", label: "Planificado" },
      IN_PROGRESS: { color: "bg-purple-500/20 text-purple-400", label: "En Proceso" },
      COMPLETED: { color: "bg-green-500/20 text-green-400", label: "Completado" },
      CANCELLED: { color: "bg-red-500/20 text-red-400", label: "Cancelado" }
    };
    const { color, label } = config[status] || config.PLANNED;
    return <span className={`px-3 py-1 rounded-full text-xs ${color}`}>{label}</span>;
  };

  const getPriorityBadge = (priority) => {
    const config = {
      HIGH: { color: "bg-red-500/20 text-red-400", label: "Alta" },
      NORMAL: { color: "bg-yellow-500/20 text-yellow-400", label: "Normal" },
      LOW: { color: "bg-green-500/20 text-green-400", label: "Baja" }
    };
    const { color, label } = config[priority] || config.NORMAL;
    return <span className={`px-3 py-1 rounded-full text-xs ${color}`}>{label}</span>;
  };

  const columns = [
    {
      key: "order_id",
      label: "Nº Orden",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-mono font-semibold">{value}</span>
    },
    {
      key: "article_code",
      label: "Artículo",
      sortable: true,
      filterable: true,
    },
    {
      key: "description",
      label: "Descripción",
      sortable: true,
      filterable: true,
    },
    {
      key: "quantity",
      label: "Cantidad",
      sortable: true,
      filterable: false,
      render: (value) => <span className="font-semibold">{value}</span>
    },
    {
      key: "produced_qty",
      label: "Fabricado",
      sortable: true,
      filterable: false,
      render: (value, row) => (
        <div>
          <span className="text-green-400 font-semibold">{value}</span>
          <span className="text-gray-500 text-xs ml-1">
            ({Math.round((value / row.quantity) * 100)}%)
          </span>
        </div>
      )
    },
    {
      key: "pending_qty",
      label: "Pendiente",
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-orange-400">{value}</span>
    },
    {
      key: "start_date",
      label: "F. Inicio",
      sortable: true,
      filterable: false,
    },
    {
      key: "priority",
      label: "Prioridad",
      sortable: true,
      filterable: false,
      render: (value) => getPriorityBadge(value)
    },
    {
      key: "status",
      label: "Estado",
      sortable: true,
      filterable: false,
      render: (value) => getStatusBadge(value)
    }
  ];

  const handleRowClick = (order) => {
    setExpandedOrder(expandedOrder?.order_id === order.order_id ? null : order);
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
      <div>
        <h1 className="text-4xl font-bold mb-2">Órdenes de Fabricación</h1>
        <p className="text-gray-400">Gestión y seguimiento de producción</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Factory className="text-[#64A70B]" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.total || 0}</p>
              <p className="text-sm text-gray-400">Total Órdenes</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Calendar className="text-blue-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.planned || 0}</p>
              <p className="text-sm text-gray-400">Planificadas</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-purple-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.in_progress || 0}</p>
              <p className="text-sm text-gray-400">En Proceso</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Package className="text-green-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.completed || 0}</p>
              <p className="text-sm text-gray-400">Completadas</p>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-effect p-6 rounded-2xl">
        <h2 className="text-2xl font-bold mb-6">Lista de Órdenes</h2>
        <SortableTable
          data={orders}
          columns={columns}
          onRowClick={handleRowClick}
          rowTestId="of-row"
        />
      </div>

      {/* Expanded Order Detail */}
      {expandedOrder && (
        <div className="glass-effect p-6 rounded-2xl border-l-4 border-[#64A70B]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-2xl font-bold">Detalle: {expandedOrder.order_id}</h3>
            <button
              onClick={() => setExpandedOrder(null)}
              className="text-gray-400 hover:text-white"
            >
              ✕
            </button>
          </div>

          {/* Tasks */}
          <div className="space-y-3">
            <h4 className="font-semibold text-lg mb-3">Tareas de Producción:</h4>
            {expandedOrder.tasks?.map((task) => (
              <div key={task.task_id} className="bg-gray-800/50 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold">{task.task_name}</span>
                  {getStatusBadge(task.status)}
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2 mb-2">
                  <div
                    className="bg-[#64A70B] h-2 rounded-full transition-all"
                    style={{ width: `${task.progress}%` }}
                  />
                </div>
                <div className="text-sm text-gray-400">Progreso: {task.progress}%</div>

                {/* Materials if task is Montaje */}
                {task.task_name === "Montaje" && task.materials && (
                  <div className="mt-3">
                    <p className="text-sm font-semibold mb-2">Materiales:</p>
                    <div className="grid grid-cols-2 gap-2">
                      {task.materials.map((mat, idx) => (
                        <div key={idx} className="text-xs bg-gray-900 p-2 rounded">
                          <div className="flex justify-between">
                            <span>{mat.material_id}</span>
                            <span className="text-gray-400">
                              {mat.quantity_consumed}/{mat.quantity_required}
                            </span>
                          </div>
                          <p className="text-gray-500">{mat.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdenesFabricacion;
