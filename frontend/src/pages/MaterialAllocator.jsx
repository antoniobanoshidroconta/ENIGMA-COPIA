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
import { GripVertical, Package, AlertTriangle, CheckCircle, Save, RotateCcw, Box } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

// Componente individual arrastrable
const SortableMaterialItem = ({ material, index }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: material.article_id });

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

  const getStockStatus = (current, min) => {
    if (current === 0) return { color: "text-red-400", label: "Sin Stock", icon: AlertTriangle };
    if (current < min) return { color: "text-orange-400", label: "Bajo Stock", icon: AlertTriangle };
    return { color: "text-green-400", label: "Stock OK", icon: CheckCircle };
  };

  const status = getStockStatus(material.current_stock, material.safety_stock);
  const StatusIcon = status.icon;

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

        {/* Material Info */}
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-semibold">{material.article_code}</h3>
            <span className={`flex items-center gap-1 text-sm ${status.color}`}>
              <StatusIcon size={16} />
              {status.label}
            </span>
          </div>
          <p className="text-sm text-gray-400 mb-2">{material.description}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex flex-col">
              <span className="text-gray-500">Stock Actual</span>
              <span className="font-semibold">{material.current_stock}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-500">Stock Mínimo</span>
              <span className="font-semibold">{material.safety_stock}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-500">Necesario</span>
              <span className="font-semibold text-orange-400">
                {material.safety_stock - material.current_stock > 0
                  ? material.safety_stock - material.current_stock
                  : 0}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-500">Categoría</span>
              <span className="font-semibold">{material.category || "N/A"}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const MaterialAllocator = () => {
  const [materials, setMaterials] = useState([]);
  const [originalMaterials, setOriginalMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasChanges, setHasChanges] = useState(false);
  const [filter, setFilter] = useState("all"); // all, critical, low

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchMaterials();
  }, []);

  const fetchMaterials = async () => {
    setLoading(true);
    try {
      // Generar datos mock temporales hasta que el backend tenga el endpoint
      const stockData = Array.from({ length: 15 }, (_, i) => ({
        article_id: `ART${String(i + 1).padStart(4, '0')}`,
        article_code: `MAT-${String(i + 1).padStart(3, '0')}`,
        description: `Material ${i + 1} - ${['Acero', 'Aluminio', 'Plástico', 'Cobre', 'Goma'][i % 5]}`,
        current_stock: Math.floor(Math.random() * 100),
        safety_stock: 50 + Math.floor(Math.random() * 50),
        category: ['A', 'B', 'C'][i % 3]
      }));

      // Cargar orden guardado del localStorage
      const savedOrder = localStorage.getItem("materialOrder");
      if (savedOrder) {
        const orderIds = JSON.parse(savedOrder);
        const orderedMaterials = orderIds
          .map((id) => stockData.find((m) => m.article_id === id))
          .filter(Boolean);

        // Agregar nuevos materiales que no estén en el orden guardado
        const newMaterials = stockData.filter(
          (m) => !orderIds.includes(m.article_id)
        );

        setMaterials([...orderedMaterials, ...newMaterials]);
        setOriginalMaterials([...orderedMaterials, ...newMaterials]);
      } else {
        // Ordenar por criticidad por defecto
        const sorted = stockData.sort((a, b) => {
          const aDiff = a.safety_stock - a.current_stock;
          const bDiff = b.safety_stock - b.current_stock;
          return bDiff - aDiff;
        });
        setMaterials(sorted);
        setOriginalMaterials(sorted);
      }
    } catch (error) {
      console.error("Error fetching materials:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setMaterials((items) => {
        const oldIndex = items.findIndex((item) => item.article_id === active.id);
        const newIndex = items.findIndex((item) => item.article_id === over.id);

        const newOrder = arrayMove(items, oldIndex, newIndex);
        setHasChanges(true);
        return newOrder;
      });
    }
  };

  const handleSave = () => {
    localStorage.setItem(
      "materialOrder",
      JSON.stringify(materials.map((m) => m.article_id))
    );
    setHasChanges(false);
    alert("✅ Prioridades de materiales guardadas correctamente");
  };

  const handleReset = () => {
    if (window.confirm("¿Restablecer el orden original?")) {
      localStorage.removeItem("materialOrder");
      setMaterials(originalMaterials);
      setHasChanges(false);
    }
  };

  const filteredMaterials = materials.filter((m) => {
    if (filter === "critical") return m.current_stock === 0;
    if (filter === "low") return m.current_stock < m.safety_stock && m.current_stock > 0;
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">
          Cargando materiales...
        </div>
      </div>
    );
  }

  const criticalCount = materials.filter((m) => m.current_stock === 0).length;
  const lowStockCount = materials.filter(
    (m) => m.current_stock < m.safety_stock && m.current_stock > 0
  ).length;

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Asignación de Materiales</h1>
          <p className="text-gray-400">
            Prioriza materiales para compra o producción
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
            <Box className="text-[#64A70B]" size={24} />
            <div>
              <p className="text-2xl font-bold">{materials.length}</p>
              <p className="text-sm text-gray-400">Total Materiales</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-red-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{criticalCount}</p>
              <p className="text-sm text-gray-400">Stock Crítico</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Package className="text-orange-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{lowStockCount}</p>
              <p className="text-sm text-gray-400">Stock Bajo</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-effect p-4 rounded-xl">
        <div className="flex gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === "all"
                ? "bg-[#64A70B] text-white"
                : "bg-gray-800 text-gray-400 hover:text-white"
            }`}
          >
            Todos ({materials.length})
          </button>
          <button
            onClick={() => setFilter("critical")}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === "critical"
                ? "bg-red-600 text-white"
                : "bg-gray-800 text-gray-400 hover:text-white"
            }`}
          >
            Críticos ({criticalCount})
          </button>
          <button
            onClick={() => setFilter("low")}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === "low"
                ? "bg-orange-600 text-white"
                : "bg-gray-800 text-gray-400 hover:text-white"
            }`}
          >
            Stock Bajo ({lowStockCount})
          </button>
        </div>
      </div>

      {/* Instructions */}
      <div className="glass-effect p-4 rounded-xl border-l-4 border-[#64A70B]">
        <p className="text-sm text-gray-300">
          💡 <strong>Instrucciones:</strong> Arrastra los materiales para
          priorizar su compra o producción. Los materiales más arriba tienen mayor
          prioridad. Guarda los cambios cuando termines.
        </p>
      </div>

      {/* Sortable List */}
      <div className="glass-effect p-6 rounded-2xl">
        <h2 className="text-2xl font-bold mb-6">Materiales</h2>

        {filteredMaterials.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            No hay materiales que coincidan con el filtro
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredMaterials.map((m) => m.article_id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {filteredMaterials.map((material, index) => (
                  <SortableMaterialItem
                    key={material.article_id}
                    material={material}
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

export default MaterialAllocator;
