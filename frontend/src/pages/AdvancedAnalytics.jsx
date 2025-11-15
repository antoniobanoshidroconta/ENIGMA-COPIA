import React, { useState, useEffect } from "react";
import axios from "axios";
import { TrendingUp, AlertCircle, Download, Calendar, BarChart3 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const AdvancedAnalytics = () => {
  const [predictions, setPredictions] = useState(null);
  const [stockAlerts, setStockAlerts] = useState(null);
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState("sales");
  const [periodDays, setPeriodDays] = useState(30);

  useEffect(() => {
    fetchAllAnalytics();
  }, []);

  useEffect(() => {
    fetchTrends();
  }, [selectedMetric, periodDays]);

  const fetchAllAnalytics = async () => {
    setLoading(true);
    try {
      const [predResp, alertsResp] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/predictions/demand?days_ahead=30`),
        axios.get(`${BACKEND_URL}/api/predictions/stock_alerts`)
      ]);

      setPredictions(predResp.data.data);
      setStockAlerts(alertsResp.data.data);
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTrends = async () => {
    try {
      const response = await axios.get(
        `${BACKEND_URL}/api/analytics/trends?metric=${selectedMetric}&period_days=${periodDays}`
      );
      setTrends(response.data.data);
    } catch (error) {
      console.error("Error fetching trends:", error);
    }
  };

  const exportData = async (type) => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/export/${type}?format=csv`, {
        responseType: "blob"
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${type}_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Error exporting:", error);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "critical":
        return "bg-red-500";
      case "high":
        return "bg-orange-500";
      case "medium":
        return "bg-yellow-500";
      default:
        return "bg-blue-500";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">Cargando analytics avanzado...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in" data-testid="advanced-analytics-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Analytics Avanzado</h1>
          <p className="text-gray-400">Predicciones, tendencias y exportación de datos</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => exportData("orders")}
            className="flex items-center gap-2 bg-gradient-to-r from-[#003E51] to-[#64A70B] px-4 py-2 rounded-lg hover:opacity-90 transition-opacity"
            data-testid="export-orders-btn"
          >
            <Download size={18} />
            Exportar Pedidos
          </button>
          <button
            onClick={() => exportData("stock")}
            className="flex items-center gap-2 bg-gradient-to-r from-[#003E51] to-[#64A70B] px-4 py-2 rounded-lg hover:opacity-90 transition-opacity"
            data-testid="export-stock-btn"
          >
            <Download size={18} />
            Exportar Stock
          </button>
        </div>
      </div>

      <Tabs defaultValue="predictions" className="w-full">
        <TabsList className="bg-gray-900 border border-gray-800 p-1 rounded-xl">
          <TabsTrigger value="predictions" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#003E51] data-[state=active]:to-[#64A70B]">
            <TrendingUp size={16} className="mr-2" />
            Predicciones
          </TabsTrigger>
          <TabsTrigger value="alerts" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#003E51] data-[state=active]:to-[#64A70B]">
            <AlertCircle size={16} className="mr-2" />
            Alertas de Stock
          </TabsTrigger>
          <TabsTrigger value="trends" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#003E51] data-[state=active]:to-[#64A70B]">
            <BarChart3 size={16} className="mr-2" />
            Tendencias
          </TabsTrigger>
        </TabsList>

        {/* Predictions Tab */}
        <TabsContent value="predictions" className="mt-6">
          {predictions && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-effect p-6 rounded-2xl">
                  <h3 className="text-sm text-gray-400 mb-2">Artículos Analizados</h3>
                  <p className="text-3xl font-bold">{predictions.total_articles}</p>
                </div>
                <div className="glass-effect p-6 rounded-2xl">
                  <h3 className="text-sm text-gray-400 mb-2">Necesitan Reorden</h3>
                  <p className="text-3xl font-bold text-orange-500">{predictions.articles_needing_reorder}</p>
                </div>
                <div className="glass-effect p-6 rounded-2xl">
                  <h3 className="text-sm text-gray-400 mb-2">Horizonte</h3>
                  <p className="text-3xl font-bold text-[#64A70B]">{predictions.days_ahead} días</p>
                </div>
              </div>

              {/* Predictions Table */}
              <div className="glass-effect p-6 rounded-2xl">
                <h3 className="text-xl font-semibold mb-4">Predicciones de Demanda</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left py-3 px-4 text-gray-400 font-medium">Artículo</th>
                        <th className="text-right py-3 px-4 text-gray-400 font-medium">Stock Actual</th>
                        <th className="text-right py-3 px-4 text-gray-400 font-medium">Demanda Pred.</th>
                        <th className="text-right py-3 px-4 text-gray-400 font-medium">Stock Recom.</th>
                        <th className="text-right py-3 px-4 text-gray-400 font-medium">Cant. Reorden</th>
                        <th className="text-center py-3 px-4 text-gray-400 font-medium">Confianza</th>
                        <th className="text-center py-3 px-4 text-gray-400 font-medium">Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {predictions.predictions.slice(0, 10).map((pred, index) => (
                        <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-semibold">{pred.article_code}</p>
                            <p className="text-xs text-gray-400">{pred.description.substring(0, 40)}</p>
                          </td>
                          <td className="py-3 px-4 text-right">{pred.current_stock.toFixed(0)}</td>
                          <td className="py-3 px-4 text-right font-semibold">{pred.predicted_demand.toFixed(0)}</td>
                          <td className="py-3 px-4 text-right text-[#64A70B]">{pred.recommended_stock.toFixed(0)}</td>
                          <td className="py-3 px-4 text-right">
                            {pred.needs_reorder && (
                              <span className="text-orange-500 font-bold">{pred.reorder_quantity.toFixed(0)}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-16 bg-gray-700 rounded-full h-2">
                                <div
                                  className="bg-[#64A70B] h-2 rounded-full"
                                  style={{ width: `${pred.confidence * 100}%` }}
                                ></div>
                              </div>
                              <span className="text-xs">{(pred.confidence * 100).toFixed(0)}%</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {pred.needs_reorder && (
                              <span className="px-3 py-1 bg-orange-500 text-white rounded-full text-xs font-medium">
                                Reordenar
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        {/* Stock Alerts Tab */}
        <TabsContent value="alerts" className="mt-6">
          {stockAlerts && (
            <div className="space-y-6">
              {/* Alert Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-effect p-6 rounded-2xl border-l-4 border-red-500">
                  <h3 className="text-sm text-gray-400 mb-2">Críticas</h3>
                  <p className="text-3xl font-bold text-red-500">{stockAlerts.by_severity.critical}</p>
                </div>
                <div className="glass-effect p-6 rounded-2xl border-l-4 border-orange-500">
                  <h3 className="text-sm text-gray-400 mb-2">Altas</h3>
                  <p className="text-3xl font-bold text-orange-500">{stockAlerts.by_severity.high}</p>
                </div>
                <div className="glass-effect p-6 rounded-2xl border-l-4 border-yellow-500">
                  <h3 className="text-sm text-gray-400 mb-2">Medias</h3>
                  <p className="text-3xl font-bold text-yellow-500">{stockAlerts.by_severity.medium}</p>
                </div>
              </div>

              {/* Alerts List */}
              <div className="glass-effect p-6 rounded-2xl">
                <h3 className="text-xl font-semibold mb-4">Alertas Proactivas</h3>
                <div className="space-y-3">
                  {stockAlerts.alerts.map((alert, index) => (
                    <div
                      key={index}
                      className={`p-4 rounded-xl border-l-4 ${getSeverityColor(alert.severity)} bg-gray-800/50`}
                      data-testid={`stock-alert-${index}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <AlertCircle size={20} className="flex-shrink-0" />
                            <h4 className="font-semibold">{alert.article_code} - {alert.type.replace("_", " ")}</h4>
                          </div>
                          <p className="text-sm text-gray-400 mb-2">{alert.message}</p>
                          <p className="text-xs text-gray-500">
                            <strong>Acción recomendada:</strong> {alert.recommended_action}
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${getSeverityColor(alert.severity)}`}>
                          {alert.severity.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends" className="mt-6">
          <div className="space-y-6">
            {/* Controls */}
            <div className="glass-effect p-6 rounded-2xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Métrica</label>
                  <Select value={selectedMetric} onValueChange={setSelectedMetric}>
                    <SelectTrigger className="bg-gray-800 border-gray-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      <SelectItem value="sales">Ventas</SelectItem>
                      <SelectItem value="stock">Stock</SelectItem>
                      <SelectItem value="production">Producción</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Período</label>
                  <Select value={periodDays.toString()} onValueChange={(v) => setPeriodDays(parseInt(v))}>
                    <SelectTrigger className="bg-gray-800 border-gray-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      <SelectItem value="7">7 días</SelectItem>
                      <SelectItem value="30">30 días</SelectItem>
                      <SelectItem value="90">90 días</SelectItem>
                      <SelectItem value="180">180 días</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Trend Chart */}
            {trends && (
              <div className="glass-effect p-6 rounded-2xl">
                <div className="mb-6">
                  <h3 className="text-xl font-semibold mb-2">Tendencia: {trends.trend === "increasing" ? "Creciente" : "Decreciente"}</h3>
                  <div className="flex gap-6 text-sm text-gray-400">
                    <div>
                      <span className="font-medium">Promedio:</span> {trends.statistics.average.toLocaleString()}
                    </div>
                    <div>
                      <span className="font-medium">Mínimo:</span> {trends.statistics.minimum.toLocaleString()}
                    </div>
                    <div>
                      <span className="font-medium">Máximo:</span> {trends.statistics.maximum.toLocaleString()}
                    </div>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={400}>
                  <AreaChart data={trends.series}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#64A70B" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#64A70B" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                    <XAxis 
                      dataKey="date" 
                      stroke="#9ca3af"
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value) => new Date(value).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' })}
                    />
                    <YAxis stroke="#9ca3af" tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1a2234',
                        border: '1px solid #2d3748',
                        borderRadius: '8px'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="value" 
                      stroke="#64A70B" 
                      fillOpacity={1} 
                      fill="url(#colorValue)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdvancedAnalytics;