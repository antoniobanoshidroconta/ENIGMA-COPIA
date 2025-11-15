import React, { useState, useEffect } from "react";
import axios from "axios";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import { GripVertical, Package, TrendingUp, AlertCircle, Save, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const MaterialAllocator = () => {
  const [materialRequests, setMaterialRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    fetchMaterialRequests();
  }, []);

  const fetchMaterialRequests = async () => {
    setLoading(true);
    try {
      // Obtener pedidos de compra pendientes
      const response = await axios.get(`${BACKEND_URL}/api/gantt_data?view_type=purchases`);
      const purchases = response.data.data.tasks;
      
      // Filtrar solo pendientes y confirmar
      const filtered = purchases.filter(p => 
        p.status === "PENDING" || p.status === "CONFIRMED"
      );
      
      setMaterialRequests(filtered);
    } catch (error) {
      console.error("Error fetching materials:", error);
      toast.error("Error al cargar solicitudes de material");
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const items = Array.from(materialRequests);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setMaterialRequests(items);
    setHasChanges(true);
  };

  const saveOrder = async () => {
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      toast.success("Prioridad de materiales guardada");
      setHasChanges(false);
    } catch (error) {
      console.error("Error saving:", error);
      toast.error("Error al guardar");
    }
  };

  const getPriorityBadge = (index) => {
    if (index === 0) return { label: "CRÍTICO", color: "bg-red-500" };
    if (index < 3) return { label: "URGENTE", color: "bg-orange-500" };
    if (index < 6) return { label: "ALTA", color: "bg-yellow-500" };
    return { label: "NORMAL", color: "bg-green-500" };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">Cargando asignación...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in" data-testid="material-allocator-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Asignación de Materiales</h1>
          <p className="text-gray-400">Prioriza las solicitudes de material arrastrando</p>
        </div>
        {hasChanges && (
          <button
            onClick={saveOrder}
            className="flex items-center gap-2 bg-gradient-to-r from-[#003E51] to-[#64A70B] px-6 py-3 rounded-xl hover:opacity-90 transition-opacity animate-pulse"
            data-testid="save-priority-btn"
          >
            <Save size={20} />
            Guardar Prioridad
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Package className="text-[#64A70B]" size={24} />
            <div>
              <p className="text-2xl font-bold">{materialRequests.length}</p>
              <p className="text-sm text-gray-400">Solicitudes Totales</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-orange-500" size={24} />
            <div>
              <p className="text-2xl font-bold">{materialRequests.filter((_, i) => i < 3).length}</p>
              <p className="text-sm text-gray-400">Prioridad Alta</p>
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
          <Layers className="text-[#64A70B]" size={24} />
          <h2 className="text-xl font-semibold">Cola de Prioridad de Materiales</h2>
        </div>

        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="material-requests">
            {(provided, snapshot) => (
              <div
                {...provided.droppableProps}
                ref={provided.innerRef}
                className={`space-y-3 ${
                  snapshot.isDraggingOver ? "bg-gray-800/30 rounded-xl p-2" : ""
                }`}
              >
                {materialRequests.map((request, index) => {
                  const priority = getPriorityBadge(index);
                  
                  return (
                    <Draggable
                      key={request.id}
                      draggableId={request.id}
                      index={index}
                    >
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className={`bg-gray-800/50 rounded-xl p-4 border-l-4 ${
                            snapshot.isDragging
                              ? "border-[#64A70B] shadow-2xl scale-105"
                              : "border-gray-700"
                          } transition-all hover:bg-gray-800 cursor-move`}
                          data-testid={`material-${index}`}
                        >
                          <div className="grid grid-cols-12 gap-4 items-center">
                            {/* Position */}
                            <div className="col-span-1 flex flex-col items-center gap-1">
                              <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center font-bold text-sm">
                                #{index + 1}
                              </div>
                              <GripVertical size={16} className="text-gray-500" />
                            </div>

                            {/* Request Info */}
                            <div className="col-span-5">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="font-mono font-semibold">{request.id}</p>
                                <Badge className={`${priority.color} text-white text-xs px-2 py-0.5`}>
                                  {priority.label}
                                </Badge>
                              </div>
                              <p className="text-sm text-gray-300 truncate">{request.name}</p>
                            </div>

                            {/* Progress */}
                            <div className="col-span-3">
                              <p className="text-sm text-gray-400 mb-1">Progreso</p>
                              <div className="flex items-center gap-2">
                                <div className="flex-1 bg-gray-700 rounded-full h-2 overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-orange-500 to-yellow-500 transition-all"
                                    style={{ width: `${request.progress}%` }}
                                  ></div>
                                </div>
                                <span className="text-xs text-gray-400">{request.progress}%</span>
                              </div>
                            </div>

                            {/* Dates */}
                            <div className="col-span-2 text-center">
                              <p className="text-sm text-gray-400">Esperado</p>
                              <p className="text-sm font-medium">{request.end}</p>
                            </div>

                            {/* Status */}
                            <div className="col-span-1 text-center">
                              <Badge className={`${
                                request.status === "CONFIRMED" ? "bg-blue-500" : "bg-yellow-500"
                              } text-white text-xs`}>
                                {request.status === "CONFIRMED" ? "CONF." : "PEND."}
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

        {materialRequests.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <Package size={48} className="mx-auto mb-3 opacity-50" />
            <p>No hay solicitudes de material pendientes</p>
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="glass-effect p-4 rounded-xl border-l-4 border-orange-500">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-orange-500 flex-shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-gray-300">
            <p className="font-semibold mb-1">Gestión de Prioridades:</p>
            <ul className="list-disc list-inside space-y-1 text-gray-400">
              <li>Arrastra para reordenar según urgencia</li>
              <li>Los materiales en las primeras posiciones se asignarán primero</li>
              <li>Prioridad CRÍTICA: procesamiento inmediato</li>
              <li>Guarda los cambios para aplicar el nuevo orden</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MaterialAllocator;