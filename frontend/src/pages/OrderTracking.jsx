import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { ChevronDown, ChevronUp, Package, Truck, AlertCircle, CheckCircle, Clock, User, Factory, MapPin, Calendar, TrendingUp, Sparkles, Loader2, MessageSquare, Send } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const OrderTracking = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedLines, setExpandedLines] = useState(new Set([]));
  const [aiSummary, setAiSummary] = useState(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [lineSummaries, setLineSummaries] = useState({});

  useEffect(() => {
    if (orderId) {
      fetchTracking(orderId);
    }
  }, [orderId]);

  const fetchTracking = async (id) => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/order_tracking/${id}`);
      setTracking(response.data.data);
    } catch (error) {
      console.error("Error fetching tracking:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      COMPLETED: "bg-green-500",
      PARTIAL_SHIPPED: "bg-blue-500",
      IN_PRODUCTION: "bg-purple-500",
      IN_PROCESS: "bg-blue-400",
      READY_TO_SHIP: "bg-teal-500",
      PENDING_STOCK: "bg-orange-500",
      PENDING_CONFIG: "bg-yellow-500",
      PENDING_MATERIAL: "bg-orange-400",
      ADMIN_HOLD: "bg-red-500",
      TECH_VALIDATION: "bg-indigo-500",
      CANCELLED: "bg-gray-500"
    };
    return colors[status] || "bg-gray-400";
  };

  const getOverallStatusColor = (status) => {
    if (status === "COMPLETED") return "from-green-500 to-green-600";
    if (status === "BLOCKED") return "from-red-500 to-red-600";
    if (status === "PARTIAL") return "from-blue-500 to-blue-600";
    return "from-gray-500 to-gray-600";
  };

  const toggleLine = (lineId) => {
    setExpandedLines(prev => {
      const newSet = new Set(prev);
      if (newSet.has(lineId)) {
        newSet.delete(lineId);
      } else {
        newSet.add(lineId);
      }
      return newSet;
    });
  };

  const generateAISummary = async () => {
    setLoadingAI(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/ai/order-summary/${orderId}`);
      setAiSummary(response.data.data.summary);
    } catch (error) {
      console.error("Error generating AI summary:", error);
      setAiSummary("Error al generar resumen. Por favor intente nuevamente.");
    } finally {
      setLoadingAI(false);
    }
  };

  const generateLineSummary = async (lineId) => {
    setLineSummaries(prev => ({ ...prev, [lineId]: "loading" }));
    try {
      const response = await axios.get(`${BACKEND_URL}/api/ai/line-summary/${orderId}/${lineId}`);
      setLineSummaries(prev => ({ ...prev, [lineId]: response.data.data.summary }));
    } catch (error) {
      console.error("Error generating line summary:", error);
      setLineSummaries(prev => ({ ...prev, [lineId]: "Error al generar resumen" }));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">Cargando seguimiento...</div>
      </div>
    );
  }

  if (!tracking) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">Pedido no encontrado</p>
        <button
          onClick={() => navigate("/orders")} 
          className="mt-4 text-[#64A70B] hover:underline"
        >
          Volver a lista de pedidos
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in" data-testid="order-tracking-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="order-tracking-title">
            Seguimiento de Pedido {tracking.order_number}
          </h1>
          <p className="text-gray-400 mt-1">Cliente: {tracking.customer_name}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate(`/order-documents/${orderId}`)}
            className="flex items-center gap-2 bg-blue-600 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            data-testid="documents-btn"
          >
            📄 Documentos
          </button>
          <button
            onClick={generateAISummary}
            disabled={loadingAI}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-purple-700 px-4 py-2 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
            data-testid="ai-summary-btn"
          >
            {loadingAI ? (
              <><Loader2 className="animate-spin" size={18} /> Generando...</>
            ) : (
              <><Sparkles size={18} /> Resumen IA</>
            )}
          </button>
          <button
            onClick={() => navigate("/orders")}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
            data-testid="back-to-orders-btn"
          >
            ← Volver a Lista
          </button>
        </div>
      </div>

      {/* Información Cliente y Comercial */}
      <div className="glass-effect p-6 rounded-2xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-gray-400 mb-1">Empresa</p>
            <p className="text-lg font-semibold">{tracking.nombre_empresa || tracking.customer_name}</p>
          </div>
          <div>
            <p className="text-sm text-gray-400 mb-1">Comercial</p>
            <p className="text-lg font-semibold">
              {tracking.comercial_nombre && tracking.comercial_apellido 
                ? `${tracking.comercial_nombre} ${tracking.comercial_apellido}` 
                : "No asignado"}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-400 mb-1">Tipo de Pedido</p>
            <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
              tracking.tipo_pedido === "obra" ? "bg-blue-500/20 text-blue-400" : "bg-green-500/20 text-green-400"
            }`}>
              {tracking.tipo_pedido === "obra" ? "Obra" : "Día a Día"}
            </span>
          </div>
        </div>
      </div>

      {/* AI Summary */}
      {aiSummary && (
        <div className="glass-effect p-6 rounded-2xl border-l-4 border-purple-500" data-testid="ai-summary-panel">
          <div className="flex items-center gap-3 mb-4">
            <Sparkles className="text-purple-500" size={24} />
            <h3 className="text-xl font-semibold">Resumen Inteligente (Gemini 2.0 Flash)</h3>
          </div>
          <div className="prose prose-invert max-w-none">
            <p className="text-gray-300 whitespace-pre-line">{aiSummary}</p>
          </div>
        </div>
      )}

      {/* Overview Card */}
      <div className={`glass-effect p-6 rounded-2xl bg-gradient-to-r ${getOverallStatusColor(tracking.overall_status)}`}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-white">
          <div data-testid="overall-status">
            <p className="text-sm opacity-90">Estado General</p>
            <p className="text-2xl font-bold mt-1">{tracking.overall_status_label}</p>
          </div>
          <div data-testid="completion-percentage">
            <p className="text-sm opacity-90">Completado</p>
            <p className="text-2xl font-bold mt-1">{tracking.completion_percentage}%</p>
          </div>
          <div>
            <p className="text-sm opacity-90">Fecha de Entrega</p>
            <p className="text-xl font-semibold mt-1">{tracking.delivery_date}</p>
          </div>
          <div>
            <p className="text-sm opacity-90">Prioridad</p>
            <p className="text-xl font-semibold mt-1">{tracking.priority}</p>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-effect p-4 rounded-xl" data-testid="total-lines">
          <div className="flex items-center gap-3">
            <Package className="text-[#64A70B]" size={24} />
            <div>
              <p className="text-2xl font-bold">{tracking.total_lines}</p>
              <p className="text-sm text-gray-400">Líneas Totales</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl" data-testid="completed-lines">
          <div className="flex items-center gap-3">
            <CheckCircle className="text-green-500" size={24} />
            <div>
              <p className="text-2xl font-bold">{tracking.completed_lines}</p>
              <p className="text-sm text-gray-400">Completadas</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl" data-testid="blocked-lines">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-red-500" size={24} />
            <div>
              <p className="text-2xl font-bold">{tracking.blocked_lines}</p>
              <p className="text-sm text-gray-400">Bloqueadas</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl" data-testid="in-process-lines">
          <div className="flex items-center gap-3">
            <Clock className="text-blue-500" size={24} />
            <div>
              <p className="text-2xl font-bold">{tracking.in_process_lines}</p>
              <p className="text-sm text-gray-400">En Proceso</p>
            </div>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {tracking.alerts && tracking.alerts.length > 0 && (
        <div className="glass-effect p-6 rounded-2xl border-l-4 border-red-500" data-testid="alerts-section">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle className="text-red-500" size={24} />
            <h2 className="text-xl font-semibold">Alertas Activas</h2>
          </div>
          <div className="space-y-2">
            {tracking.alerts.map((alert, index) => (
              <div key={index} className="bg-red-500/10 border border-red-500/30 rounded-lg p-3" data-testid={`alert-${index}`}>
                <p className="text-sm">
                  <strong>Línea {alert.line_number} - {alert.article_code}:</strong> {alert.message}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lines Detail */}
      <div className="glass-effect p-6 rounded-2xl" data-testid="lines-section">
        <h2 className="text-2xl font-bold mb-6">Detalle por Línea</h2>
        <div className="space-y-4">
          {tracking.lines.map((line) => (
            <div
              key={line.line_id}
              className="bg-gray-800/50 rounded-xl overflow-hidden border border-gray-700"
              data-testid={`line-${line.line_number}`}
            >
              {/* Line Header - Clickable */}
              <div
                onClick={() => toggleLine(line.line_id)}
                className="p-4 cursor-pointer hover:bg-gray-800/70 transition-colors"
              >
                <div className="grid grid-cols-12 gap-4 items-center">
                  <div className="col-span-1 text-center">
                    <div className="w-8 h-8 rounded-full bg-[#003E51] flex items-center justify-center font-bold">
                      {line.line_number}
                    </div>
                  </div>
                  <div className="col-span-4">
                    <p className="font-semibold">{line.article_code}</p>
                    <p className="text-sm text-gray-400 truncate">{line.description}</p>
                  </div>
                  <div className="col-span-2 text-center">
                    <p className="text-sm text-gray-400">Cantidad</p>
                    <p className="font-semibold">{line.quantity_ordered} / {line.quantity_shipped} enviado</p>
                  </div>
                  <div className="col-span-2 text-center">
                    <Badge className={`${getStatusColor(line.status)} text-white px-3 py-1`}>
                      {line.status_label}
                    </Badge>
                  </div>
                  <div className="col-span-2 text-center">
                    <p className="text-sm text-gray-400">Gestor</p>
                    <p className="text-xs font-medium">{line.manager_name}</p>
                  </div>
                  <div className="col-span-1 text-center">
                    {expandedLines.has(line.line_id) ? (
                      <ChevronUp className="text-gray-400" size={20} />
                    ) : (
                      <ChevronDown className="text-gray-400" size={20} />
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                {line.status !== "CANCELLED" && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                      <span>Progreso</span>
                      <span>{((line.quantity_shipped / line.quantity_ordered) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-[#003E51] to-[#64A70B] h-2 rounded-full transition-all"
                        style={{ width: `${(line.quantity_shipped / line.quantity_ordered) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>

              {/* Expanded Detail */}
              {expandedLines.has(line.line_id) && (
                <div className="p-4 bg-gray-900/50 border-t border-gray-700">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Column - Status & Stock */}
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-semibold text-sm text-gray-300 mb-2">Estado y Gestión</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2">
                            <User size={16} className="text-gray-400" />
                            <span className="text-gray-400">Gestor:</span>
                            <span className="font-medium">{line.manager_name} ({line.manager_department})</span>
                          </div>
                          {line.is_blocked && (
                            <div className="bg-red-500/10 border border-red-500/30 rounded p-2 mt-2">
                              <p className="text-red-400 font-semibold">Bloqueado: {line.block_type}</p>
                              <p className="text-xs text-gray-300 mt-1">{line.block_reason}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {(line.categoria_a1 || line.categoria_a2 || line.categoria_a3) && (
                        <div>
                          <h4 className="font-semibold text-sm text-gray-300 mb-2">Categorías del Artículo</h4>
                          <div className="space-y-2 text-sm">
                            {line.categoria_a1 && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Categoría A1:</span>
                                <span className="font-medium">{line.categoria_a1}</span>
                              </div>
                            )}
                            {line.categoria_a2 && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Categoría A2:</span>
                                <span className="font-medium">{line.categoria_a2}</span>
                              </div>
                            )}
                            {line.categoria_a3 && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Categoría A3:</span>
                                <span className="font-medium">{line.categoria_a3}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div>
                        <h4 className="font-semibold text-sm text-gray-300 mb-2">Stock y Disponibilidad</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Stock Disponible:</span>
                            <span className={line.available_stock >= line.quantity_pending ? "text-green-400" : "text-red-400"}>
                              {line.available_stock}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Pendiente:</span>
                            <span>{line.quantity_pending}</span>
                          </div>
                          {line.stock_location && (
                            <div className="flex items-center gap-2">
                              <MapPin size={16} className="text-gray-400" />
                              <span className="text-gray-400">Ubicación:</span>
                              <span>{line.stock_location}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right Column - Production & Dates */}
                    <div className="space-y-4">
                      {line.production_order_id && (
                        <div>
                          <h4 className="font-semibold text-sm text-gray-300 mb-2">Producción</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <Factory size={16} className="text-gray-400" />
                              <span className="text-gray-400">Orden:</span>
                              <span className="font-mono">{line.production_order_id}</span>
                            </div>
                            <div>
                              <div className="flex justify-between text-xs text-gray-400 mb-1">
                                <span>Progreso Producción</span>
                                <span>{line.production_progress}%</span>
                              </div>
                              <div className="w-full bg-gray-700 rounded-full h-2">
                                <div
                                  className="bg-purple-500 h-2 rounded-full transition-all"
                                  style={{ width: `${line.production_progress}%` }}
                                ></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      <div>
                        <h4 className="font-semibold text-sm text-gray-300 mb-2">Fechas</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2">
                            <Calendar size={16} className="text-gray-400" />
                            <span className="text-gray-400">Envío Esperado:</span>
                            <span>{line.expected_ship_date}</span>
                          </div>
                        </div>
                      </div>

                      {line.requires_config && line.config_pending_items.length > 0 && (
                        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded p-3">
                          <p className="text-yellow-400 font-semibold text-sm mb-2">Pendiente Configuración:</p>
                          <ul className="text-xs space-y-1">
                            {line.config_pending_items.map((item, idx) => (
                              <li key={idx} className="text-gray-300">• {item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Shipments */}
      {tracking.shipments && tracking.shipments.length > 0 && (
        <div className="glass-effect p-6 rounded-2xl" data-testid="shipments-section">
          <div className="flex items-center gap-3 mb-4">
            <Truck className="text-[#64A70B]" size={24} />
            <h2 className="text-xl font-semibold">Envíos Realizados</h2>
          </div>
          <div className="space-y-3">
            {tracking.shipments.map((shipment, index) => (
              <div key={index} className="bg-gray-800/50 rounded-lg p-4" data-testid={`shipment-${index}`}>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <div>
                    <p className="text-xs text-gray-400">ID Envío</p>
                    <p className="font-mono font-semibold">{shipment.shipment_id}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Línea / Artículo</p>
                    <p className="font-medium">L{shipment.line_number} - {shipment.article_code}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Cantidad</p>
                    <p className="font-semibold">{shipment.quantity}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Transportista / Tracking</p>
                    <p className="font-medium">{shipment.carrier}</p>
                    <p className="text-xs text-blue-400">{shipment.tracking_number}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Fecha Envío</p>
                    <p className="font-medium">{shipment.shipment_date}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Comentarios */}
      <div className="glass-effect p-6 rounded-2xl">
        <div className="flex items-center gap-2 mb-4">
          <MessageSquare className="text-blue-400" size={24} />
          <h2 className="text-xl font-semibold">Comentarios del Pedido</h2>
        </div>
        
        {/* Área de comentarios existentes */}
        <div className="space-y-3 max-h-64 overflow-y-auto mb-4 p-4 bg-gray-900/50 rounded-lg">
          {tracking.comments && tracking.comments.length > 0 ? (
            tracking.comments.map((comment, index) => (
              <div key={index} className="bg-gray-800/50 p-3 rounded-lg border border-gray-700">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm font-medium text-blue-400">{comment.author || 'Sistema'}</span>
                  <span className="text-xs text-gray-500">{new Date(comment.date).toLocaleString('es-ES')}</span>
                </div>
                <p className="text-sm text-gray-300 whitespace-pre-wrap">{comment.text}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500 text-center py-4">
              No hay comentarios aún. Agrega el primero para documentar el estado del pedido.
            </p>
          )}
        </div>

        {/* Input para nuevo comentario */}
        <div className="flex gap-2">
          <textarea
            placeholder="Escribe un comentario sobre el estado del pedido..."
            className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            rows="3"
          />
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors self-end">
            <Send size={18} />
            Enviar
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          💡 Los comentarios serán analizados por IA para determinar el estado real del pedido
        </p>
      </div>

      {/* History */}
      {tracking.history && tracking.history.length > 0 && (
        <div className="glass-effect p-6 rounded-2xl" data-testid="history-section">
          <h2 className="text-xl font-semibold mb-4">Historial de Cambios</h2>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {tracking.history.slice(0, 15).map((event, index) => (
              <div key={index} className="flex gap-4 pb-3 border-b border-gray-800 last:border-0" data-testid={`history-${index}`}>
                <div className="flex-shrink-0 w-2 h-2 mt-2 rounded-full bg-[#64A70B]"></div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-sm">
                      {event.line_number && `Línea ${event.line_number} - `}
                      {event.event_type === "status_change" && "Cambio de Estado"}
                      {event.event_type === "assignment" && "Asignación"}
                      {event.event_type === "block" && "Bloqueo"}
                      {event.event_type === "shipment" && "Envío"}
                    </p>
                    <span className="text-xs text-gray-500">{new Date(event.change_date).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-gray-400 mt-1">{event.reason}</p>
                  <p className="text-xs text-gray-500 mt-1">Por: {event.changed_by}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderTracking;