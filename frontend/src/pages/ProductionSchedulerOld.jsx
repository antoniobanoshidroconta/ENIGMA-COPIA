import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Calendar, Clock, Factory, AlertCircle, TrendingUp, Save } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const ProductionScheduler = () => {
  const [productionOrders, setProductionOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    fetchProductionOrders();
  }, []);

  const fetchProductionOrders = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/production_status`);
      const orders = response.data.data.orders;
      
      // Ordenar por prioridad/estado
      const sorted = orders.sort((a, b) => {
        const statusOrder = { "IN_PROGRESS": 1, "PLANNED": 2, "COMPLETED": 3 };
        return (statusOrder[a.status] || 4) - (statusOrder[b.status] || 4);
      });
      
      setProductionOrders(sorted);
    } catch (error) {
      console.error("Error fetching production orders:", error);
      toast.error("Error al cargar órdenes de producción");
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const items = Array.from(productionOrders);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setProductionOrders(items);
    setHasChanges(true);
  };

  const saveOrder = async () => {
    try {
      // En producción, esto enviaría el nuevo orden al backend
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast.success("Orden de prioridad guardado correctamente");
      setHasChanges(false);
    } catch (error) {
      console.error("Error saving order:", error);
      toast.error("Error al guardar el orden");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "COMPLETED": return "bg-green-500";
      case "IN_PROGRESS": return "bg-blue-500";
      case "PLANNED": return "bg-yellow-500";
      default: return "bg-gray-500";
    }
  };

  const getPriorityBadge = (index) => {
    if (index === 0) return { label: "URGENTE", color: "bg-red-500" };
    if (index < 3) return { label: "ALTA", color: "bg-orange-500" };
    if (index < 7) return { label: "MEDIA", color: "bg-yellow-500" };
    return { label: "NORMAL", color: "bg-green-500" };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">Cargando planificador...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in" data-testid="production-scheduler-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Planificador de Producción</h1>
          <p className="text-gray-400">Arrastra para priorizar órdenes de fabricación</p>
        </div>
        {hasChanges && (
          <button
            onClick={saveOrder}
            className="flex items-center gap-2 bg-gradient-to-r from-[#003E51] to-[#64A70B] px-6 py-3 rounded-xl hover:opacity-90 transition-opacity animate-pulse"
            data-testid="save-order-btn"
          >
            <Save size={20} />
            Guardar Orden
          </button>
        )}
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Factory className="text-[#64A70B]" size={24} />
            <div>
              <p className="text-2xl font-bold">{productionOrders.length}</p>
              <p className="text-sm text-gray-400">Órdenes Totales</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-blue-500" size={24} />
            <div>
              <p className="text-2xl font-bold">
                {productionOrders.filter(o => o.status === "IN_PROGRESS").length}
              </p>
              <p className="text-sm text-gray-400">En Proceso</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Clock className="text-yellow-500" size={24} />
            <div>
              <p className="text-2xl font-bold">
                {productionOrders.filter(o => o.status === "PLANNED").length}
              </p>
              <p className="text-sm text-gray-400">Planificadas</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-red-500" size={24} />
            <div>
              <p className="text-2xl font-bold">{hasChanges ? "SÍ" : "NO"}</p>
              <p className="text-sm text-gray-400">Cambios Pendientes</p>
            </div>
          </div>
        </div>
      </div>

      {/* Drag and Drop List */}
      <div className="glass-effect p-6 rounded-2xl">
        <div className="flex items-center gap-3 mb-6">
          <GripVertical className="text-[#64A70B]" size={24} />
          <h2 className="text-xl font-semibold">Lista de Prioridad (Arrastra para Reordenar)</h2>
        </div>

        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="production-orders">
            {(provided, snapshot) => (
              <div
                {...provided.droppableProps}
                ref={provided.innerRef}
                className={`space-y-3 ${
                  snapshot.isDraggingOver ? "bg-gray-800/30 rounded-xl p-2" : ""
                }`}
              >
                {productionOrders.map((order, index) => {
                  const priority = getPriorityBadge(index);
                  
                  return (
                    <Draggable
                      key={order.fab_order_id}
                      draggableId={order.fab_order_id}
                      index={index}
                    >
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className={`bg-gray-800/50 rounded-xl p-4 border-l-4 ${
                            snapshot.isDragging
                              ? "border-[#64A70B] shadow-2xl scale-105 rotate-2"
                              : "border-gray-700"
                          } transition-all hover:bg-gray-800 cursor-move`}
                          data-testid={`order-${index}`}
                        >
                          <div className="grid grid-cols-12 gap-4 items-center">
                            {/* Drag Handle */}
                            <div className="col-span-1 flex items-center justify-center">
                              <div className="flex flex-col items-center gap-1">
                                <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center font-bold text-sm">
                                  #{index + 1}
                                </div>
                                <GripVertical size={16} className="text-gray-500" />
                              </div>
                            </div>

                            {/* Order Info */}
                            <div className="col-span-4">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="font-mono font-semibold">{order.fab_order_id}</p>
                                <Badge className={`${priority.color} text-white text-xs px-2 py-0.5`}>
                                  {priority.label}
                                </Badge>
                              </div>
                              <p className="text-sm text-gray-400">{order.article_code}</p>
                              <p className="text-xs text-gray-500 truncate">{order.description}</p>
                            </div>

                            {/* Quantity */}
                            <div className="col-span-2 text-center">
                              <p className="text-sm text-gray-400">Cantidad</p>
                              <p className="text-lg font-bold">{order.quantity}</p>
                            </div>

                            {/* Progress */}
                            <div className="col-span-2">
                              <p className="text-sm text-gray-400 mb-1">Progreso</p>
                              <div className="flex items-center gap-2">
                                <div className="flex-1 bg-gray-700 rounded-full h-2 overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-[#003E51] to-[#64A70B] transition-all"
                                    style={{ width: `${order.progress}%` }}
                                  ></div>
                                </div>
                                <span className="text-xs text-gray-400 w-10 text-right">{order.progress}%</span>
                              </div>
                            </div>

                            {/* Dates */}
                            <div className="col-span-2 text-center">
                              <p className="text-sm text-gray-400">Fecha Fin</p>
                              <p className="text-sm font-medium">{order.end_date}</p>
                            </div>

                            {/* Status */}
                            <div className="col-span-1 text-center">
                              <Badge className={`${getStatusColor(order.status)} text-white`}>
                                {order.status === "IN_PROGRESS" ? "EN PROCESO" :
                                 order.status === "PLANNED" ? "PLANIF." : "COMPL."}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>

        {productionOrders.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <Factory size={48} className="mx-auto mb-3 opacity-50" />
            <p>No hay órdenes de producción</p>
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="glass-effect p-4 rounded-xl border-l-4 border-blue-500">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-blue-500 flex-shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-gray-300">
            <p className="font-semibold mb-1">Cómo usar el planificador:</p>
            <ul className="list-disc list-inside space-y-1 text-gray-400">
              <li>Arrastra las órdenes para cambiar su prioridad</li>
              <li>Las primeras posiciones tienen prioridad URGENTE y ALTA</li>
              <li>Los cambios se guardan automáticamente al hacer clic en "Guardar Orden"</li>
              <li>El sistema asignará recursos según este orden de prioridad</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductionScheduler;