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
import { GripVertical, Calendar, Factory, Package, TrendingUp, Save, RotateCcw } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

// Componente individual arrastrable
const SortableOrderItem = ({ order, index }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: order.fab_order_id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const getPriorityColor = (priority) => {
    if (priority === 1) return "border-red-500 bg-red-500/10";
    if (priority <= 3) return "border-orange-500 bg-orange-500/10";
    if (priority <= 5) return "border-yellow-500 bg-yellow-500/10";
    return "border-green-500 bg-green-500/10";
  };

  const getStatusColor = (status) => {
    const colors = {
      PLANNED: "bg-blue-500/20 text-blue-400",
      IN_PROGRESS: "bg-purple-500/20 text-purple-400",
      COMPLETED: "bg-green-500/20 text-green-400",
    };
    return colors[status] || "bg-gray-500/20 text-gray-400";
  };

  const getStatusLabel = (status) => {
    const labels = {
      PLANNED: "Planificado",
      IN_PROGRESS: "En Proceso",
      COMPLETED: "Completado",
    };
    return labels[status] || status;
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`glass-effect p-4 rounded-xl border-2 ${getPriorityColor(
        index + 1
      )} hover:shadow-lg transition-all`}
    >
      <div className="flex items-center gap-4">
        {/* Drag Handle */}
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing flex-shrink-0"
        >
          <GripVertical
            className="text-gray-400 hover:text-[#64A70B] transition-colors"
            size={24}
          />
        </div>

        {/* Priority Badge */}
        <div className="flex-shrink-0">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#003E51] to-[#64A70B] flex items-center justify-center">
            <span className="text-xl font-bold">{index + 1}</span>
          </div>
        </div>

        {/* Order Info */}
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-semibold">{order.fab_order_id}</h3>
            <span
              className={`px-3 py-1 rounded-full text-xs ${getStatusColor(
                order.status
              )}`}
            >
              {getStatusLabel(order.status)}
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex items-center gap-2 text-gray-400">
              <Package size={16} />
              <span>{order.article_code}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <Factory size={16} />
              <span>Cant: {order.quantity}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <Calendar size={16} />
              <span>{order.start_date}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <TrendingUp size={16} />
              <span>{order.progress}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ProductionScheduler = () => {
  const [orders, setOrders] = useState([]);
  const [originalOrders, setOriginalOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasChanges, setHasChanges] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/kpis`);
      const manufacturingOrders = response.data.data.manufacturing_orders || [];

      // Cargar orden guardado del localStorage
      const savedOrder = localStorage.getItem("productionOrder");
      if (savedOrder) {
        const orderIds = JSON.parse(savedOrder);
        const orderedOrders = orderIds
          .map((id) => manufacturingOrders.find((o) => o.fab_order_id === id))
          .filter(Boolean);

        // Agregar nuevos pedidos que no estén en el orden guardado
        const newOrders = manufacturingOrders.filter(
          (o) => !orderIds.includes(o.fab_order_id)
        );

        setOrders([...orderedOrders, ...newOrders]);
        setOriginalOrders([...orderedOrders, ...newOrders]);
      } else {
        setOrders(manufacturingOrders);
        setOriginalOrders(manufacturingOrders);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setOrders((items) => {
        const oldIndex = items.findIndex((item) => item.fab_order_id === active.id);
        const newIndex = items.findIndex((item) => item.fab_order_id === over.id);

        const newOrder = arrayMove(items, oldIndex, newIndex);
        setHasChanges(true);
        return newOrder;
      });
    }
  };

  const handleSave = () => {
    // Guardar el nuevo orden en localStorage
    localStorage.setItem(
      "productionOrder",
      JSON.stringify(orders.map((o) => o.fab_order_id))
    );
    setHasChanges(false);
    alert("✅ Prioridades guardadas correctamente");
  };

  const handleReset = () => {
    if (window.confirm("¿Restablecer el orden original?")) {
      localStorage.removeItem("productionOrder");
      setOrders(originalOrders);
      setHasChanges(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">
          Cargando órdenes...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Planificador de Producción</h1>
          <p className="text-gray-400">
            Arrastra y suelta para reordenar prioridades
          </p>
        </div>
        <div className="flex gap-3">
          {hasChanges && (
            <>
              <button
                onClick={handleSave}
                className="flex items-center gap-2 bg-gradient-to-r from-[#003E51] to-[#64A70B] px-4 py-2 rounded-lg hover:opacity-90 transition-opacity"
              >
                <Save size={18} />
                Guardar Cambios
              </button>
              <button
                onClick={handleReset}
                className="flex items-center gap-2 bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
              >
                <RotateCcw size={18} />
                Restablecer
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Factory className="text-[#64A70B]" size={24} />
            <div>
              <p className="text-2xl font-bold">{orders.length}</p>
              <p className="text-sm text-gray-400">Órdenes Totales</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-blue-400" size={24} />
            <div>
              <p className="text-2xl font-bold">
                {orders.filter((o) => o.status === "IN_PROGRESS").length}
              </p>
              <p className="text-sm text-gray-400">En Proceso</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Package className="text-green-400" size={24} />
            <div>
              <p className="text-2xl font-bold">
                {orders.filter((o) => o.status === "COMPLETED").length}
              </p>
              <p className="text-sm text-gray-400">Completadas</p>
            </div>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="glass-effect p-4 rounded-xl border-l-4 border-[#64A70B]">
        <p className="text-sm text-gray-300">
          💡 <strong>Instrucciones:</strong> Haz click en el icono{" "}
          <GripVertical className="inline" size={16} /> y arrastra las órdenes
          para cambiar su prioridad. La posición 1 (arriba) es la más prioritaria.
          Haz clic en "Guardar Cambios" para aplicar.
        </p>
      </div>

      {/* Sortable List */}
      <div className="glass-effect p-6 rounded-2xl">
        <h2 className="text-2xl font-bold mb-6">Órdenes de Producción</h2>

        {orders.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            No hay órdenes de producción disponibles
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={orders.map((o) => o.fab_order_id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {orders.map((order, index) => (
                  <SortableOrderItem
                    key={order.fab_order_id}
                    order={order}
                    index={index}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
};

export default ProductionScheduler;
