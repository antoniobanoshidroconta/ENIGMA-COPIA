import React, { useState, useEffect } from "react";
import axios from "axios";
import { Calendar as CalendarIcon, Filter, RefreshCw } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Planner = () => {
  const [ganttData, setGanttData] = useState(null);
  const [viewType, setViewType] = useState("manufacturing");
  const [loading, setLoading] = useState(true);
  const [timeScale, setTimeScale] = useState([30]);

  useEffect(() => {
    fetchGanttData();
  }, [viewType]);

  const fetchGanttData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/gantt_data?view_type=${viewType}`);
      setGanttData(response.data.data);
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