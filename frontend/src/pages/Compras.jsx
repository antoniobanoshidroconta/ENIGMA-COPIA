import React, { useState, useEffect } from "react";
import axios from "axios";
import { ShoppingCart, Package, Calendar, TrendingDown, CheckCircle, AlertCircle } from "lucide-react";
import SortableTable from "../components/SortableTable";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Compras = () => {
  const [orders, setOrders] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/purchases`);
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
      CONFIRMED: { color: "bg-blue-500/20 text-blue-400", label: "Confirmado" },
      PARTIAL: { color: "bg-orange-500/20 text-orange-400", label: "Parcial" },
      RECEIVED: { color: "bg-green-500/20 text-green-400", label: "Recibido" }
    };
    const { color, label } = config[status] || config.PENDING;
    return <span className={`px-3 py-1 rounded-full text-xs ${color}`}>{label}</span>;
  };

  const columns = [
    {
      key: "order_id",
      label: "Nº Pedido",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-mono font-semibold">{value}</span>
    },
    {
      key: "supplier_name",
      label: "Proveedor",
      sortable: true,
      filterable: true,
    },
    {
      key: "order_date",
      label: "F. Pedido",
      sortable: true,
      filterable: false,
    },
    {
      key: "expected_date",
      label: "F. Esperada",
      sortable: true,
      filterable: false,
    },
    {
      key: "reception_date",
      label: "F. Recepción",
      sortable: true,
      filterable: false,
      render: (value) => value || <span className="text-gray-500">-</span>
    },
    {
      key: "confirmed_shipment",
      label: "Envío Confirmado",
      sortable: true,
      filterable: false,
      render: (value) => value ? (
        <CheckCircle className="text-green-400" size={20} />
      ) : (
        <AlertCircle className="text-gray-500" size={20} />
      )
    },
    {
      key: "total_amount",
      label: "Total",
      sortable: true,
      filterable: false,
      render: (value) => <span className="font-semibold">{value.toFixed(2)} €</span>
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
        <div className="text-xl text-gray-400 animate-pulse">Cargando pedidos de compra...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2">Pedidos de Compra</h1>
        <p className="text-gray-400">Gestión de compras y recepciones</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <ShoppingCart className="text-[#64A70B]" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.total || 0}</p>
              <p className="text-sm text-gray-400">Total Pedidos</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Calendar className="text-yellow-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.pending || 0}</p>
              <p className="text-sm text-gray-400">Pendientes</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <CheckCircle className="text-blue-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.confirmed || 0}</p>
              <p className="text-sm text-gray-400">Confirmados</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Package className="text-orange-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.partial || 0}</p>
              <p className="text-sm text-gray-400">Parciales</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <TrendingDown className="text-red-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.total_pending_reception || 0}</p>
              <p className="text-sm text-gray-400">Pend. Recibir</p>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-effect p-6 rounded-2xl">
        <h2 className="text-2xl font-bold mb-6">Lista de Pedidos de Compra</h2>
        <SortableTable
          data={orders}
          columns={columns}
          onRowClick={handleRowClick}
          rowTestId="purchase-row"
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

          {/* Lines */}
          <div className="space-y-3">
            <h4 className="font-semibold text-lg mb-3">Líneas del Pedido:</h4>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left py-2">Artículo</th>
                    <th className="text-left py-2">Descripción</th>
                    <th className="text-right py-2">Cantidad</th>
                    <th className="text-right py-2">Recibido</th>
                    <th className="text-right py-2">Pendiente</th>
                    <th className="text-right py-2">Precio Unit.</th>
                    <th className="text-right py-2">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {expandedOrder.lines?.map((line) => (
                    <tr key={line.line_id} className="border-b border-gray-800">
                      <td className="py-2 font-mono text-sm">{line.article_code}</td>
                      <td className="py-2 text-sm">{line.description}</td>
                      <td className="py-2 text-right">{line.quantity}</td>
                      <td className="py-2 text-right text-green-400">{line.received_qty}</td>
                      <td className="py-2 text-right text-orange-400">{line.pending_qty}</td>
                      <td className="py-2 text-right">{line.unit_price.toFixed(2)} €</td>
                      <td className="py-2 text-right font-semibold">{line.total.toFixed(2)} €</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Compras;
