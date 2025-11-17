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

  return (
    <div className="space-y-6 fade-in" data-testid="planner-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2" data-testid="planner-title">Planificador - Cronograma Gantt</h1>
          <p className="text-gray-400">Visualización temporal de órdenes de fabricación con checkpoints</p>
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
              <Clock className="text-blue-500" size={24} />
              <div>
                <p className="text-2xl font-bold">{statistics.fabrication_ready}</p>
                <p className="text-sm text-gray-400">Listas para Fabricar</p>
              </div>
            </div>
          </div>
          <div className="glass-effect p-4 rounded-xl">
            <div className="flex items-center gap-3">
              <AlertCircle className="text-purple-500" size={24} />
              <div>
                <p className="text-2xl font-bold">{statistics.in_progress}</p>
                <p className="text-sm text-gray-400">En Progreso</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Controls Panel */}
      <div className="glass-effect p-6 rounded-2xl" data-testid="controls-panel">
        <div className="flex items-center gap-4 mb-4">
          <Filter size={20} className="text-gray-400" />
          <h3 className="text-lg font-semibold">Configuración de Vista</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">Escala Temporal</label>
            <Select defaultValue="month" onValueChange={handleViewModeChange}>
              <SelectTrigger className="w-full bg-gray-800 border-gray-700" data-testid="view-mode-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700">
                <SelectItem value="day">Vista Diaria</SelectItem>
                <SelectItem value="week">Vista Semanal</SelectItem>
                <SelectItem value="month">Vista Mensual</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <label className="block text-sm text-gray-400 mb-2">Leyenda de Checkpoints</label>
            <div className="flex gap-4 items-center">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-500"></div>
                <span className="text-xs text-gray-300">Material Disponible</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-blue-500"></div>
                <span className="text-xs text-gray-300">Listo para Fabricar</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-orange-500"></div>
                <span className="text-xs text-gray-300">Pausado</span>
              </div>
            </div>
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