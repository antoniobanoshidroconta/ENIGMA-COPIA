import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Calendar as CalendarIcon, Filter, RefreshCw, CheckCircle2, Clock, AlertCircle, ShoppingCart, Wrench } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import GanttChartComponent from "../components/GanttChartComponent";
import { ViewMode } from "gantt-task-react";
import "../styles/gantt.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Planner = () => {
  const navigate = useNavigate();
  const [ganttData, setGanttData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState(ViewMode.Month);
  const [statistics, setStatistics] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => {
    fetchGanttData();
  }, []);

  const fetchGanttData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/gantt_planner`);
      if (response.data.success) {
        // Transformar datos del backend al formato de gantt-task-react
        const tasks = response.data.data.tasks.map(task => ({
          id: task.id,
          name: `${task.name} - ${task.article_code}`,
          start: new Date(task.start),
          end: new Date(task.end),
          progress: task.progress,
          type: 'task',
          styles: {
            backgroundColor: task.color === 'blue' ? '#3B82F6' : task.color === 'green' ? '#10B981' : '#EF4444',
            backgroundSelectedColor: task.color === 'blue' ? '#2563EB' : task.color === 'green' ? '#059669' : '#DC2626',
            progressColor: task.color === 'blue' ? '#1D4ED8' : task.color === 'green' ? '#047857' : '#B91C1C',
            progressSelectedColor: task.color === 'blue' ? '#1E40AF' : task.color === 'green' ? '#065F46' : '#991B1B'
          },
          material_status: task.material_status,
          color: task.color,
          icon: task.icon,
          is_ready: task.is_ready,
          material_message: task.material_message,
          material_details: task.material_details,
          article_code: task.article_code,
          quantity: task.quantity,
          pending: task.pending
        }));
        
        setGanttData({ tasks });
        setStatistics(response.data.data.statistics);
      }
    } catch (error) {
      console.error("Error fetching Gantt data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewModeChange = (mode) => {
    switch (mode) {
      case "day":
        setViewMode(ViewMode.Day);
        break;
      case "week":
        setViewMode(ViewMode.Week);
        break;
      case "month":
        setViewMode(ViewMode.Month);
        break;
      default:
        setViewMode(ViewMode.Month);
    }
  };

  const handleTaskClick = (task) => {
    setSelectedTask(task);
  };

  const getIconForStatus = (icon) => {
    switch(icon) {
      case 'shopping-cart':
        return <ShoppingCart size={20} />;
      case 'wrench':
        return <Wrench size={20} />;
      case 'alert-triangle':
        return <AlertCircle size={20} />;
      default:
        return <CheckCircle2 size={20} />;
    }
  };

  return (
    <div className="space-y-6 fade-in" data-testid="planner-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2" data-testid="planner-title">Planificador - Cronograma Gantt</h1>
          <p className="text-gray-400">Órdenes de fabricación con disponibilidad de materiales</p>
        </div>
        <button
          onClick={fetchGanttData}
          className="flex items-center gap-2 bg-gradient-to-r from-[#003E51] to-[#64A70B] px-6 py-3 rounded-xl hover:opacity-90 transition-opacity"
          data-testid="refresh-btn"
        >
          <RefreshCw size={20} />
          Actualizar
        </button>
      </div>

      {/* Legend */}
      <div className="glass-effect p-4 rounded-xl">
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Leyenda de Estados:</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-green-500 flex items-center justify-center">
              <Wrench size={16} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-green-400">Listo para fabricar</p>
              <p className="text-xs text-gray-500">Material disponible en stock</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-blue-500 flex items-center justify-center">
              <ShoppingCart size={16} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-blue-400">Material en camino</p>
              <p className="text-xs text-gray-500">Compras pendientes completan stock</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-red-500 flex items-center justify-center">
              <AlertCircle size={16} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-red-400">Falta material</p>
              <p className="text-xs text-gray-500">Sin stock suficiente</p>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      {statistics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="glass-effect p-4 rounded-xl">
            <div className="flex items-center gap-3">
              <CalendarIcon className="text-[#64A70B]" size={24} />
              <div>
                <p className="text-2xl font-bold">{statistics.total_tasks}</p>
                <p className="text-sm text-gray-400">Tareas Totales</p>
              </div>
            </div>
          </div>
          <div className="glass-effect p-4 rounded-xl">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="text-green-500" size={24} />
              <div>
                <p className="text-2xl font-bold">{statistics.material_ready}</p>
                <p className="text-sm text-gray-400">Material Listo</p>
              </div>
            </div>
          </div>
          <div className="glass-effect p-4 rounded-xl">
            <div className="flex items-center gap-3">
              <ShoppingCart className="text-blue-500" size={24} />
              <div>
                <p className="text-2xl font-bold">{statistics.material_incoming}</p>
                <p className="text-sm text-gray-400">Material en Compra</p>
              </div>
            </div>
          </div>
          <div className="glass-effect p-4 rounded-xl">
            <div className="flex items-center gap-3">
              <AlertCircle className="text-red-500" size={24} />
              <div>
                <p className="text-2xl font-bold">{statistics.material_missing}</p>
                <p className="text-sm text-gray-400">Falta Material</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Mode Selector */}
      <div className="glass-effect p-4 rounded-xl">
        <div className="flex items-center gap-4">
          <Filter size={20} className="text-gray-400" />
          <span className="text-gray-300 font-semibold">Vista:</span>
          <Select value={viewMode} onValueChange={handleViewModeChange}>
            <SelectTrigger className="w-40 bg-gray-800 border-gray-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700">
              <SelectItem value="day">Día</SelectItem>
              <SelectItem value="week">Semana</SelectItem>
              <SelectItem value="month">Mes</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Gantt Chart */}
      {loading ? (
        <div className="glass-effect p-12 rounded-xl text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#64A70B] mx-auto mb-4"></div>
          <p className="text-gray-400">Cargando cronograma...</p>
        </div>
      ) : ganttData && ganttData.tasks && ganttData.tasks.length > 0 ? (
        <div className="glass-effect p-6 rounded-xl overflow-x-auto">
          <GanttChartComponent 
            tasks={ganttData.tasks} 
            viewMode={viewMode}
            onTaskClick={handleTaskClick}
          />
        </div>
      ) : (
        <div className="glass-effect p-12 rounded-xl text-center">
          <CalendarIcon size={48} className="mx-auto text-gray-600 mb-4" />
          <p className="text-gray-400 text-lg">No hay órdenes de fabricación activas</p>
        </div>
      )}

      {/* Task Detail Modal */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setSelectedTask(null)}>
          <div className="glass-effect p-6 rounded-2xl max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  selectedTask.color === 'green' ? 'bg-green-500' : 
                  selectedTask.color === 'blue' ? 'bg-blue-500' : 'bg-red-500'
                }`}>
                  {getIconForStatus(selectedTask.icon)}
                </div>
                <div>
                  <h3 className="text-xl font-bold">{selectedTask.name}</h3>
                  <p className="text-sm text-gray-400">{selectedTask.material_message}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTask(null)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-gray-300 mb-3">Detalles de la Orden</h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-400">Artículo:</span>
                    <p className="font-mono text-cyan-400">{selectedTask.article_code}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">Cantidad Total:</span>
                    <p className="font-semibold text-white">{selectedTask.quantity}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">Pendiente:</span>
                    <p className="font-semibold text-orange-400">{selectedTask.pending}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">Progreso:</span>
                    <p className="font-semibold text-blue-400">{selectedTask.progress}%</p>
                  </div>
                </div>
              </div>

              {selectedTask.material_details && (
                <div className="bg-gray-800/50 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-300 mb-3">Análisis de Materiales</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Necesario:</span>
                      <span className="font-semibold text-white">{selectedTask.material_details.needed}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Stock Actual:</span>
                      <span className="font-semibold text-blue-400">{selectedTask.material_details.stock}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Compras Pendientes:</span>
                      <span className="font-semibold text-blue-400">{selectedTask.material_details.purchases}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Ventas Comprometidas:</span>
                      <span className="font-semibold text-orange-400">{selectedTask.material_details.sales}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Otras Fabricaciones:</span>
                      <span className="font-semibold text-purple-400">{selectedTask.material_details.other_mo}</span>
                    </div>
                    <div className="border-t border-gray-700 pt-2 mt-2 flex justify-between">
                      <span className="text-gray-300 font-semibold">Disponible:</span>
                      <span className={`font-bold ${
                        selectedTask.material_details.available >= selectedTask.material_details.needed 
                          ? 'text-green-400' 
                          : 'text-red-400'
                      }`}>
                        {selectedTask.material_details.available}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  onClick={() => setSelectedTask(null)}
                  className="bg-gradient-to-r from-[#003E51] to-[#64A70B] hover:opacity-90 text-white px-6 py-2 rounded-lg transition-opacity"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Planner;