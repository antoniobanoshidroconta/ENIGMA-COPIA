import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Calendar as CalendarIcon, Filter, RefreshCw, CheckCircle2, Clock, AlertCircle } from "lucide-react";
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

      {/* Gantt Chart View */}
      <div className="glass-effect p-6 rounded-2xl" data-testid="gantt-view">
        <div className="flex items-center gap-3 mb-6">
          <CalendarIcon size={24} className="text-[#64A70B]" />
          <h2 className="text-xl font-semibold">Cronograma de Producción</h2>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-400 animate-pulse">Cargando cronograma...</div>
        ) : ganttData && ganttData.tasks && ganttData.tasks.length > 0 ? (
          <div className="gantt-wrapper-dark bg-gray-800 rounded-lg p-4 border border-gray-700" data-testid="gantt-chart">
            <GanttChartComponent tasks={ganttData.tasks} viewMode={viewMode} />
          </div>
        ) : (
          <div className="text-center py-12 text-gray-400">No hay órdenes de fabricación activas</div>
        )}
      </div>

      {/* Checkpoints Details */}
      {ganttData && ganttData.tasks && ganttData.tasks.length > 0 && (
        <div className="glass-effect p-6 rounded-2xl">
          <h3 className="text-xl font-semibold mb-4">Checkpoints de Órdenes</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Orden</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Período</th>
                  <th className="text-center py-3 px-4 text-gray-400 font-medium">Material Listo</th>
                  <th className="text-center py-3 px-4 text-gray-400 font-medium">Listo Fabricar</th>
                  <th className="text-center py-3 px-4 text-gray-400 font-medium">Progreso</th>
                </tr>
              </thead>
              <tbody>
                {ganttData.tasks.slice(0, 10).map((task, index) => {
                  // Formatear fechas a DD/MM/YYYY
                  const formatDate = (dateStr) => {
                    const date = new Date(dateStr);
                    const day = String(date.getDate()).padStart(2, '0');
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const year = date.getFullYear();
                    return `${day}/${month}/${year}`;
                  };
                  
                  return (
                    <tr key={task.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                      <td className="py-3 px-4 font-mono text-sm">{task.name}</td>
                      <td className="py-3 px-4 text-sm text-gray-300">
                        {formatDate(task.start)} → {formatDate(task.end)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {task.checkpoints[0].is_ready ? (
                          <CheckCircle2 className="inline text-green-500" size={20} />
                        ) : (
                          <Clock className="inline text-yellow-500" size={20} />
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {task.checkpoints[1].is_ready ? (
                          <CheckCircle2 className="inline text-blue-500" size={20} />
                        ) : (
                          <Clock className="inline text-gray-500" size={20} />
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-20 bg-gray-700 rounded-full h-2">
                            <div
                              className="bg-gradient-to-r from-[#003E51] to-[#64A70B] h-2 rounded-full"
                              style={{ width: `${task.progress}%` }}
                            ></div>
                          </div>
                          <span className="text-sm">{task.progress}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Planner;