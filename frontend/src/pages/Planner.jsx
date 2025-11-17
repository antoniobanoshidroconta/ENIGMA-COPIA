import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Calendar as CalendarIcon, Filter, RefreshCw, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import GanttChartComponent from "../components/GanttChartComponent";
import { ViewMode } from "gantt-task-react";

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
      setGanttData(response.data.data);
      setStatistics(response.data.data.statistics);
    } catch (error) {
      console.error("Error fetching Gantt data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "COMPLETED":
      case "DELIVERED":
      case "RECEIVED":
        return "bg-green-500";
      case "IN_PROGRESS":
      case "SHIPPED":
      case "CONFIRMED":
        return "bg-blue-500";
      case "PLANNED":
      case "PENDING":
        return "bg-yellow-500";
      default:
        return "bg-gray-500";
    }
  };

  const getPriorityColor = (priority) => {
    if (priority === "HIGH") return "border-red-500";
    if (priority === "LOW") return "border-green-500";
    return "border-gray-500";
  };

  return (
    <div className="space-y-8 fade-in" data-testid="planner-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2" data-testid="planner-title">Planificador</h1>
          <p className="text-gray-400">Gestión de calendario y recursos</p>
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

      {/* Quick Access Cards - Drag & Drop Tools */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div 
          onClick={() => navigate('/production-scheduler')}
          className="glass-effect p-6 rounded-2xl border-2 border-gray-700 hover:border-[#64A70B] transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
              <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold mb-1 group-hover:text-[#64A70B] transition-colors">
                Priorizar Producción
              </h3>
              <p className="text-sm text-gray-400">
                Arrastra y ordena las órdenes de fabricación por prioridad
              </p>
            </div>
            <div className="text-gray-400 group-hover:text-[#64A70B] transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </div>

        <div 
          onClick={() => navigate('/material-allocator')}
          className="glass-effect p-6 rounded-2xl border-2 border-gray-700 hover:border-[#64A70B] transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-orange-500/20 to-red-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
              <svg className="w-8 h-8 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold mb-1 group-hover:text-[#64A70B] transition-colors">
                Priorizar Materiales
              </h3>
              <p className="text-sm text-gray-400">
                Ordena materiales por urgencia de compra o producción
              </p>
            </div>
            <div className="text-gray-400 group-hover:text-[#64A70B] transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="glass-effect p-6 rounded-2xl" data-testid="filters-panel">
        <div className="flex items-center gap-4 mb-6">
          <Filter size={20} className="text-gray-400" />
          <h3 className="text-lg font-semibold">Filtros y Configuración</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm text-gray-400 mb-2">Tipo de Vista</label>
            <Select value={viewType} onValueChange={setViewType}>
              <SelectTrigger className="w-full bg-gray-800 border-gray-700" data-testid="view-type-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700">
                <SelectItem value="manufacturing">Fabricación</SelectItem>
                <SelectItem value="sales">Ventas</SelectItem>
                <SelectItem value="purchases">Compras</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">
              Escala de Tiempo: {timeScale[0]} días
            </label>
            <Slider
              value={timeScale}
              onValueChange={setTimeScale}
              min={7}
              max={90}
              step={1}
              className="w-full"
              data-testid="time-scale-slider"
            />
          </div>
        </div>
      </div>

      {/* Gantt View */}
      <div className="glass-effect p-6 rounded-2xl" data-testid="gantt-view">
        <div className="flex items-center gap-3 mb-6">
          <CalendarIcon size={24} className="text-[#64A70B]" />
          <h2 className="text-xl font-semibold">
            Vista de Gantt - {viewType === "manufacturing" ? "Fabricación" : viewType === "sales" ? "Ventas" : "Compras"}
          </h2>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-400 animate-pulse">Cargando datos...</div>
        ) : ganttData && ganttData.tasks.length > 0 ? (
          <div className="space-y-3 overflow-x-auto" data-testid="gantt-tasks">
            <div className="min-w-[800px]">
              {/* Header */}
              <div className="grid grid-cols-12 gap-4 pb-3 border-b border-gray-700 text-sm text-gray-400 font-semibold">
                <div className="col-span-4">Tarea</div>
                <div className="col-span-2">Inicio</div>
                <div className="col-span-2">Fin</div>
                <div className="col-span-2">Progreso</div>
                <div className="col-span-2">Estado</div>
              </div>

              {/* Tasks */}
              {ganttData.tasks.slice(0, 20).map((task, index) => (
                <div
                  key={task.id}
                  className={`grid grid-cols-12 gap-4 py-4 border-b border-gray-800 hover:bg-gray-800/50 transition-colors ${
                    task.priority ? getPriorityColor(task.priority) : ""
                  } border-l-4 pl-4`}
                  data-testid={`task-${index}`}
                >
                  <div className="col-span-4">
                    <p className="font-medium text-sm">{task.name}</p>
                    <p className="text-xs text-gray-500 mt-1">{task.id}</p>
                  </div>
                  <div className="col-span-2 text-sm text-gray-400">{task.start}</div>
                  <div className="col-span-2 text-sm text-gray-400">{task.end}</div>
                  <div className="col-span-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-700 rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#003E51] to-[#64A70B] transition-all"
                          style={{ width: `${task.progress}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-gray-400">{task.progress}%</span>
                    </div>
                  </div>
                  <div className="col-span-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                      {task.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-400">No hay datos disponibles</div>
        )}
      </div>
    </div>
  );
};

export default Planner;