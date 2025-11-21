import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Search, Filter, Eye, AlertCircle, Package, TrendingUp, Upload, MessageSquare, User, ChevronDown, ChevronUp, Split, Merge, Bot } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import FileUploadInfo from "../components/FileUploadInfo";
import SalesChatbot from "../components/SalesChatbot";
import SalesOrdersChatDrawer from "../components/SalesOrdersChatDrawer";
import OrderDetailModal from "../components/OrderDetailModal";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const OrdersList = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrders, setExpandedOrders] = useState(new Set());
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [selectedLineForSplit, setSelectedLineForSplit] = useState(null);
  const [splitQuantities, setSplitQuantities] = useState("");
  const [filters, setFilters] = useState({
    status: "all",
    priority: "all",
    requiresAttention: "all",
    type: "all",
    searchTerm: ""
  });
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [selectedOrderForDetail, setSelectedOrderForDetail] = useState(null);
  const [orderDetailModalOpen, setOrderDetailModalOpen] = useState(false);

  const toggleOrderExpansion = (orderId) => {
    // Solo permitir un pedido expandido a la vez
    if (expandedOrders.has(orderId)) {
      // Si ya está expandido, colapsarlo
      setExpandedOrders(new Set());
    } else {
      // Si no está expandido, expandir solo este y colapsar los demás
      setExpandedOrders(new Set([orderId]));
    }
  };

  const handleSplitLine = async () => {
    if (!selectedLineForSplit || !splitQuantities) return;
    
    try {
      const quantities = splitQuantities.split(",").map(q => parseInt(q.trim())).filter(q => !isNaN(q));
      
      if (quantities.length < 2) {
        alert("Debes especificar al menos 2 cantidades separadas por comas");
        return;
      }
      
      const response = await axios.post(
        `${BACKEND_URL}/api/order_tracking/${selectedLineForSplit.orderId}/line/${selectedLineForSplit.lineId}/split`,
        {
          split_quantities: quantities,
          reason: "División manual de entrega",
          split_by: "Usuario"
        }
      );
      
      if (response.data.success) {
        alert(`Línea dividida exitosamente en ${quantities.length} partes`);
        setShowSplitModal(false);
        setSplitQuantities("");
        setSelectedLineForSplit(null);
        fetchOrders();
      }
    } catch (error) {
      console.error("Error dividiendo línea:", error);
      alert("Error al dividir la línea");
    }
  };

  const openSplitModal = (orderId, lineId, lineInfo) => {
    setSelectedLineForSplit({ orderId, lineId, info: lineInfo });
    setShowSplitModal(true);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/get_data?collection=sales_orders`);
      const salesData = response.data.data || [];
      
      // AGRUPAR líneas por CodOrder (cada línea es un documento)
      const ordersMap = new Map();
      
      salesData.forEach(item => {
        const orderCode = item.CodOrder || item.codOrder || item._id;
        const totalQty = parseFloat(item.Quantity || item.Cantidad || item.quantity || 0);
        const deliveredQty = parseFloat(item.deliveredQuantity || item.CantidadEntregada || item.QuantityDelivered || 0);
        const pendingQty = totalQty - deliveredQty;
        
        // Crear línea
        const line = {
          line_id: item.idSOLine || item._id,
          line_number: item.NumLinea || 1,
          article_id: item.IDArticle || item.idArticle || "N/A",
          article_code: item.IDArticle || item.idArticle || "N/A",
          description: item.description || item.DescripcionArticulo || `Artículo ${item.IDArticle || item.idArticle}`,
          quantity: totalQty,
          delivered_qty: deliveredQty,
          pending_qty: pendingQty
        };
        
        // Si el pedido ya existe, agregar línea
        if (ordersMap.has(orderCode)) {
          const existingOrder = ordersMap.get(orderCode);
          existingOrder.lines.push(line);
          existingOrder.total_lines = existingOrder.lines.length;
          existingOrder.total_qty += totalQty;
          existingOrder.delivered_qty += deliveredQty;
          existingOrder.pending_qty += pendingQty;
          existingOrder.completion_percentage = existingOrder.total_qty > 0 
            ? Math.round((existingOrder.delivered_qty / existingOrder.total_qty) * 100) 
            : 0;
        } else {
          // Crear nuevo pedido
          ordersMap.set(orderCode, {
            order_id: orderCode,
            order_code: orderCode,
            order_number: orderCode,
            customer_name: item.customerName || item.IDCustomer || "Cliente",
            order_date: item.orderDate || item.OrderDate || new Date().toISOString().split('T')[0],
            delivery_date: item.deliveryDate || item.DeliveryDate || new Date().toISOString().split('T')[0],
            status: item.status || item.Status || "PENDING",
            status_label: item.status || item.Status || "PENDIENTE",
            priority: item.priority || item.Priority || 5,
            completion_percentage: totalQty > 0 ? Math.round((deliveredQty / totalQty) * 100) : 0,
            tipo_pedido: item.tipoPedido || item.TipoPedido || "dia/dia",
            responsible_manager: item.responsibleManager || "Sin asignar",
            requires_attention: pendingQty > 0 && new Date(item.deliveryDate || item.DeliveryDate) < new Date(),
            has_comments: false,
            total_lines: 1,
            total_qty: totalQty,
            delivered_qty: deliveredQty,
            pending_qty: pendingQty,
            days_until_delivery: Math.ceil((new Date(item.deliveryDate || item.DeliveryDate) - new Date()) / (1000 * 60 * 60 * 24)),
            article_id: item.IDArticle || item.idArticle || "N/A",
            lines: [line]
          });
        }
      });
      
      // Convertir Map a Array
      const mappedOrders = Array.from(ordersMap.values());
      
      setOrders(mappedOrders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    if (status === "COMPLETED") return "bg-green-500";
    if (status === "BLOCKED") return "bg-red-500";
    if (status === "PARTIAL") return "bg-blue-500";
    return "bg-gray-500";
  };

  const getPriorityColor = (priority) => {
    if (priority === "HIGH") return "text-red-400";
    if (priority === "NORMAL") return "text-blue-400";
    return "text-green-400";
  };

  const filteredOrders = orders.filter(order => {
    if (filters.status !== "all" && order.status !== filters.status) return false;
    if (filters.priority !== "all" && order.priority !== filters.priority) return false;
    if (filters.type !== "all" && order.type !== filters.type) return false;
    if (filters.requiresAttention !== "all") {
      const needsAttention = filters.requiresAttention === "true";
      if (order.requires_attention !== needsAttention) return false;
    }
    if (filters.searchTerm && !order.order_number.toLowerCase().includes(filters.searchTerm.toLowerCase()) &&
        !order.customer_name.toLowerCase().includes(filters.searchTerm.toLowerCase())) {
      return false;
    }
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">Cargando pedidos...</div>
      </div>
    );
  }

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
      const response = await axios.post(`${BACKEND_URL}/api/upload_csv?target_collection=sales_orders`, formData, {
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

  return (
    <div className="space-y-6 fade-in" data-testid="orders-list-page">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold mb-2" data-testid="orders-list-title">Lista de Pedidos</h1>
          <p className="text-gray-400">Seguimiento detallado de todos los pedidos</p>
        </div>
        
        <div className="flex gap-3">
          {/* Botón Chat General */}
          <button
            onClick={() => setChatDrawerOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-[#003E51] to-[#64A70B] hover:opacity-90 text-white px-4 py-2 rounded-lg transition-all"
            title="Abrir chat general de pedidos"
          >
            <MessageSquare size={18} />
            <span className="font-medium">Chat Pedidos</span>
          </button>
          
          {/* Botón Cargar CSV */}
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
              { name: "CodOrder", description: "Código del pedido" },
              { name: "NumLinea (Num Linea)", description: "Número de línea" },
              { name: "OrderDate", description: "Fecha pedido" },
              { name: "IDCustomer", description: "ID del cliente" },
              { name: "IDArticle", description: "Código artículo" },
              { name: "Descripción artículo", description: "Descripción" },
              { name: "Cantidad (Quantity)", description: "Cantidad pedida" },
              { name: "Cantidad Entregada (deliveredQuantity)", description: "Ya entregado" },
              { name: "Delivery date (DeliveryDate)", description: "Fecha entrega" }
            ]}
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Package className="text-[#64A70B]" size={24} />
            <div>
              <p className="text-2xl font-bold">{orders.length}</p>
              <p className="text-sm text-gray-400">Total Pedidos</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-green-500" size={24} />
            <div>
              <p className="text-2xl font-bold">{orders.filter(o => o.status === "COMPLETED").length}</p>
              <p className="text-sm text-gray-400">Completados</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-red-500" size={24} />
            <div>
              <p className="text-2xl font-bold">{orders.filter(o => o.requires_attention).length}</p>
              <p className="text-sm text-gray-400">Requieren Atención</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Package className="text-blue-500" size={24} />
            <div>
              <p className="text-2xl font-bold">{orders.filter(o => o.has_blocks).length}</p>
              <p className="text-sm text-gray-400">Con Bloqueos</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-effect p-6 rounded-2xl">
        <div className="flex items-center gap-4 mb-4">
          <Filter size={20} className="text-gray-400" />
          <h3 className="text-lg font-semibold">Filtros</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Buscar pedido o cliente..."
              value={filters.searchTerm}
              onChange={(e) => setFilters({ ...filters, searchTerm: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#64A70B]"
              data-testid="search-input"
            />
          </div>
          <Select value={filters.status} onValueChange={(value) => setFilters({ ...filters, status: value })}>
            <SelectTrigger className="bg-gray-800 border-gray-700">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700">
              <SelectItem value="all">Todos los estados</SelectItem>
              <SelectItem value="COMPLETED">Completados</SelectItem>
              <SelectItem value="BLOCKED">Bloqueados</SelectItem>
              <SelectItem value="PARTIAL">Parciales</SelectItem>
              <SelectItem value="IN_PROCESS">En Proceso</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filters.priority} onValueChange={(value) => setFilters({ ...filters, priority: value })}>
            <SelectTrigger className="bg-gray-800 border-gray-700">
              <SelectValue placeholder="Prioridad" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700">
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="HIGH">Alta</SelectItem>
              <SelectItem value="NORMAL">Normal</SelectItem>
              <SelectItem value="LOW">Baja</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filters.type} onValueChange={(value) => setFilters({ ...filters, type: value })}>
            <SelectTrigger className="bg-gray-800 border-gray-700">
              <SelectValue placeholder="Tipo Pedido" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700">
              <SelectItem value="all">Todos los tipos</SelectItem>
              <SelectItem value="DIA">DIA</SelectItem>
              <SelectItem value="OBRA">OBRA</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filters.requiresAttention} onValueChange={(value) => setFilters({ ...filters, requiresAttention: value })}>
            <SelectTrigger className="bg-gray-800 border-gray-700">
              <SelectValue placeholder="Atención" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700">
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="true">Requieren Atención</SelectItem>
              <SelectItem value="false">Sin Problemas</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="glass-effect p-6 rounded-2xl">
        <h3 className="text-xl font-semibold mb-4">Pedidos ({filteredOrders.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-center py-3 px-4 text-gray-400 font-medium w-12"></th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Pedido</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Cliente</th>
                <th className="text-center py-3 px-4 text-gray-400 font-medium">Tipo</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Responsable</th>
                <th className="text-center py-3 px-4 text-gray-400 font-medium">Estado</th>
                <th className="text-center py-3 px-4 text-gray-400 font-medium">Prioridad</th>
                <th className="text-center py-3 px-4 text-gray-400 font-medium">Líneas</th>
                <th className="text-center py-3 px-4 text-gray-400 font-medium">Completado</th>
                <th className="text-center py-3 px-4 text-gray-400 font-medium">Entrega</th>
                <th className="text-center py-3 px-4 text-gray-400 font-medium">Alertas</th>
                <th className="text-center py-3 px-4 text-gray-400 font-medium">Acción</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order, index) => (
                <React.Fragment key={order.order_id}>
                  <tr
                    className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors"
                    data-testid={`order-row-${index}`}
                  >
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => toggleOrderExpansion(order.order_id)}
                        className="text-gray-400 hover:text-white transition-colors"
                      >
                        {expandedOrders.has(order.order_id) ? (
                          <ChevronUp size={20} />
                        ) : (
                          <ChevronDown size={20} />
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold">{order.order_number}</td>
                    <td className="py-3 px-4">{order.customer_name}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      order.tipo_pedido === 'obra' 
                        ? 'bg-purple-500/20 text-purple-400' 
                        : 'bg-blue-500/20 text-blue-400'
                    }`}>
                      {order.tipo_pedido === 'obra' ? 'OBRA' : 'DIA/DIA'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <User size={16} className="text-gray-400" />
                      <span className="text-sm text-gray-300">{order.responsible_manager || 'Sin asignar'}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`${getStatusColor(order.status)} text-white px-3 py-1 rounded-full text-xs font-medium`}>
                      {order.status_label}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`${getPriorityColor(order.priority)} font-semibold`}>
                      {order.priority}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">{order.total_lines}</td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-16 bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-[#003E51] to-[#64A70B] h-2 rounded-full"
                          style={{ width: `${order.completion_percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-sm">{order.completion_percentage}%</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center text-sm">
                    <div>
                      <p>{order.delivery_date}</p>
                      <p className={`text-xs mt-1 ${
                        order.days_until_delivery < 0 ? "text-red-400" :
                        order.days_until_delivery < 7 ? "text-yellow-400" :
                        "text-gray-400"
                      }`}>
                        {order.days_until_delivery < 0 ? "Atrasado" : `${order.days_until_delivery} días`}
                      </p>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      {order.requires_attention && (
                        <AlertCircle className="text-red-500" size={20} />
                      )}
                      {order.has_comments && (
                        <MessageSquare className="text-blue-400" size={18} title="Tiene comentarios" />
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={() => {
                        setSelectedOrderForDetail(order);
                        setOrderDetailModalOpen(true);
                      }}
                      className="bg-gradient-to-r from-[#003E51] to-[#64A70B] px-4 py-2 rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2 mx-auto"
                      data-testid={`view-order-${index}`}
                    >
                      <Eye size={16} />
                      Ver Detalle
                    </button>
                  </td>
                </tr>

                {/* Fila expandible con líneas del pedido */}
                {expandedOrders.has(order.order_id) && (
                  <tr className="bg-gray-900/50">
                    <td colSpan="12" className="py-4 px-6">
                      <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-blue-400 mb-3">Líneas del Pedido #{order.order_number}</h4>
                        <div className="grid grid-cols-9 gap-3 text-xs font-medium text-gray-400 border-b border-gray-700 pb-2">
                          <div>Artículo</div>
                          <div>Descripción</div>
                          <div className="text-center">Cantidad</div>
                          <div className="text-center">Entregada</div>
                          <div className="text-center">Pendiente</div>
                          <div className="text-center">Estado</div>
                          <div className="text-center">Progreso</div>
                          <div className="text-center">Resumen IA</div>
                          <div className="text-center">Acciones</div>
                        </div>
                        {/* Líneas reales del pedido */}
                        {order.lines && order.lines.map((line, lineIdx) => {
                          const progress = line.quantity > 0 ? Math.round((line.delivered_qty / line.quantity) * 100) : 0;
                          
                          return (
                            <div key={lineIdx} className="grid grid-cols-9 gap-3 text-sm py-2 border-b border-gray-800/50 items-center">
                              <div className="font-mono text-blue-400 text-xs">{line.article_code}</div>
                              <div className="text-gray-300 text-xs">{line.description}</div>
                              <div className="text-center text-white font-semibold">{line.quantity}</div>
                              <div className="text-center text-green-400 font-semibold">{line.delivered_qty}</div>
                              <div className="text-center text-orange-400 font-semibold">{line.pending_qty}</div>
                              <div className="text-center">
                                <span className={`px-2 py-1 rounded-full text-xs ${
                                  progress === 100 ? 'bg-green-500/20 text-green-400' :
                                  progress > 50 ? 'bg-blue-500/20 text-blue-400' :
                                  'bg-orange-500/20 text-orange-400'
                                }`}>
                                  {progress === 100 ? 'Completado' : progress > 0 ? 'Parcial' : 'Pendiente'}
                                </span>
                              </div>
                              <div className="text-center">
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 bg-gray-700 rounded-full h-2">
                                    <div
                                      className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full"
                                      style={{ width: `${progress}%` }}
                                    ></div>
                                  </div>
                                  <span className="text-xs text-gray-400 w-8">{progress}%</span>
                                </div>
                              </div>
                              <div className="text-center">
                                <button
                                  onClick={async () => {
                                    try {
                                      const token = localStorage.getItem("token");
                                      const response = await axios.post(
                                        `${BACKEND_URL}/api/orders/${order.order_id}/ai-summary`,
                                        {},
                                        { headers: { Authorization: `Bearer ${token}` } }
                                      );
                                      if (response.data.success) {
                                        alert(`📊 Resumen IA:\n\n${response.data.summary}`);
                                      }
                                    } catch (error) {
                                      console.error("Error generando resumen:", error);
                                      alert("Error al generar resumen de IA");
                                    }
                                  }}
                                  className="flex items-center gap-1 bg-purple-600 hover:bg-purple-700 text-white px-2 py-1 rounded text-xs transition-colors mx-auto"
                                  title="Generar resumen con IA"
                                >
                                  <Bot size={12} />
                                  IA
                                </button>
                              </div>
                              <div className="text-center flex gap-1 justify-center">
                                <button
                                  onClick={() => openSplitModal(order.order_id, line.line_id, { article: line.article_code, quantity: line.quantity })}
                                  className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-xs transition-colors"
                                  title="Partir entrega"
                                >
                                  <Split size={12} />
                                  Partir
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {filteredOrders.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            No se encontraron pedidos con los filtros aplicados
          </div>
        )}
      </div>

      {/* Modal para partir línea */}
      {showSplitModal && selectedLineForSplit && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setShowSplitModal(false)}>
          <div className="glass-effect p-6 rounded-2xl max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold mb-4 text-[#64A70B]">Partir Entrega</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-400">Artículo:</p>
                <p className="font-mono text-white">{selectedLineForSplit.info.article}</p>
              </div>
              <div>
                <p className="text-sm text-gray-400">Cantidad original:</p>
                <p className="text-lg font-bold text-white">{selectedLineForSplit.info.quantity} unidades</p>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Cantidades para dividir (separadas por comas):
                </label>
                <input
                  type="text"
                  value={splitQuantities}
                  onChange={(e) => setSplitQuantities(e.target.value)}
                  placeholder="Ej: 30, 20, 50"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#64A70B]"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Ejemplo: "30, 20, 50" dividirá la línea en 3 entregas
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleSplitLine}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-90 text-white px-4 py-2 rounded-lg transition-opacity"
                >
                  Confirmar División
                </button>
                <button
                  onClick={() => {
                    setShowSplitModal(false);
                    setSplitQuantities("");
                  }}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chat Components */}
      <SalesChatbot />
      <SalesOrdersChatDrawer 
        isOpen={chatDrawerOpen} 
        onClose={() => setChatDrawerOpen(false)} 
      />
      
      {/* Order Detail Modal */}
      <OrderDetailModal
        order={selectedOrderForDetail}
        isOpen={orderDetailModalOpen}
        onClose={() => {
          setOrderDetailModalOpen(false);
          setSelectedOrderForDetail(null);
        }}
      />
    </div>
  );
};

export default OrdersList;