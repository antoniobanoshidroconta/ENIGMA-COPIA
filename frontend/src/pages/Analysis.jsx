import React, { useState, useEffect } from "react";
import axios from "axios";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { TrendingUp, AlertTriangle, Award } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Analysis = () => {
  const [abcData, setAbcData] = useState(null);
  const [deadStock, setDeadStock] = useState(null);
  const [supplierScorecard, setSupplierScorecard] = useState(null);
  const [loading, setLoading] = useState({ abc: true, dead: true, supplier: true });

  useEffect(() => {
    fetchAbcAnalysis();
    fetchDeadStock();
    fetchSupplierScorecard();
  }, []);

  const fetchAbcAnalysis = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/abc_analysis`);
      setAbcData(response.data.data);
    } catch (error) {
      console.error("Error fetching ABC analysis:", error);
    } finally {
      setLoading(prev => ({ ...prev, abc: false }));
    }
  };

  const fetchDeadStock = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/dead_stock?days_threshold=90`);
      setDeadStock(response.data.data);
    } catch (error) {
      console.error("Error fetching dead stock:", error);
    } finally {
      setLoading(prev => ({ ...prev, dead: false }));
    }
  };

  const fetchSupplierScorecard = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/supplier_scorecard`);
      setSupplierScorecard(response.data.data);
    } catch (error) {
      console.error("Error fetching supplier scorecard:", error);
    } finally {
      setLoading(prev => ({ ...prev, supplier: false }));
    }
  };

  const getCategoryColor = (category) => {
    if (category === "A") return "text-green-400 bg-green-500/20";
    if (category === "B") return "text-yellow-400 bg-yellow-500/20";
    return "text-red-400 bg-red-500/20";
  };

  const getPerformanceColor = (performance) => {
    if (performance === "Excellent") return "text-green-400 bg-green-500/20";
    if (performance === "Good") return "text-blue-400 bg-blue-500/20";
    if (performance === "Fair") return "text-yellow-400 bg-yellow-500/20";
    return "text-red-400 bg-red-500/20";
  };

  return (
    <div className="space-y-8 fade-in" data-testid="analysis-page">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2" data-testid="analysis-title">Análisis Avanzado</h1>
        <p className="text-gray-400">Inteligencia de negocio y optimización</p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="abc" className="w-full" data-testid="analysis-tabs">
        <TabsList className="bg-gray-900 border border-gray-800 p-1 rounded-xl">
          <TabsTrigger value="abc" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#003E51] data-[state=active]:to-[#64A70B]" data-testid="tab-abc">
            <TrendingUp size={16} className="mr-2" />
            Análisis ABC
          </TabsTrigger>
          <TabsTrigger value="dead" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#003E51] data-[state=active]:to-[#64A70B]" data-testid="tab-dead">
            <AlertTriangle size={16} className="mr-2" />
            Stock Muerto
          </TabsTrigger>
          <TabsTrigger value="supplier" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#003E51] data-[state=active]:to-[#64A70B]" data-testid="tab-supplier">
            <Award size={16} className="mr-2" />
            Proveedores
          </TabsTrigger>
        </TabsList>

        {/* ABC Analysis Tab */}
        <TabsContent value="abc" className="mt-6" data-testid="abc-content">
          {loading.abc ? (
            <div className="glass-effect p-12 rounded-2xl text-center text-gray-400 animate-pulse">
              Cargando análisis ABC...
            </div>
          ) : abcData ? (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-effect p-6 rounded-2xl">
                  <h3 className="text-lg font-semibold mb-2 text-green-400">Categoría A</h3>
                  <p className="text-3xl font-bold">{abcData.summary.A}</p>
                  <p className="text-sm text-gray-400 mt-1">Alto valor (80%)</p>
                </div>
                <div className="glass-effect p-6 rounded-2xl">
                  <h3 className="text-lg font-semibold mb-2 text-yellow-400">Categoría B</h3>
                  <p className="text-3xl font-bold">{abcData.summary.B}</p>
                  <p className="text-sm text-gray-400 mt-1">Valor medio (15%)</p>
                </div>
                <div className="glass-effect p-6 rounded-2xl">
                  <h3 className="text-lg font-semibold mb-2 text-red-400">Categoría C</h3>
                  <p className="text-3xl font-bold">{abcData.summary.C}</p>
                  <p className="text-sm text-gray-400 mt-1">Bajo valor (5%)</p>
                </div>
              </div>

              {/* Articles Table */}
              <div className="glass-effect p-6 rounded-2xl">
                <h3 className="text-xl font-semibold mb-4">Artículos Clasificados</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left py-3 px-4 text-gray-400 font-medium">Código</th>
                        <th className="text-left py-3 px-4 text-gray-400 font-medium">Descripción</th>
                        <th className="text-right py-3 px-4 text-gray-400 font-medium">Valor Ventas</th>
                        <th className="text-right py-3 px-4 text-gray-400 font-medium">% Contribución</th>
                        <th className="text-center py-3 px-4 text-gray-400 font-medium">Categoría</th>
                      </tr>
                    </thead>
                    <tbody>
                      {abcData.articles.slice(0, 15).map((article, index) => (
                        <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                          <td className="py-3 px-4 font-mono text-sm">{article.article_code}</td>
                          <td className="py-3 px-4">{article.description}</td>
                          <td className="py-3 px-4 text-right">${article.sales_value.toLocaleString()}</td>
                          <td className="py-3 px-4 text-right">{article.percentage_contribution}%</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${getCategoryColor(article.abc_category)}`}>
                              {article.abc_category}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-effect p-12 rounded-2xl text-center text-gray-400">
              No hay datos disponibles
            </div>
          )}
        </TabsContent>

        {/* Dead Stock Tab */}
        <TabsContent value="dead" className="mt-6" data-testid="dead-content">
          {loading.dead ? (
            <div className="glass-effect p-12 rounded-2xl text-center text-gray-400 animate-pulse">
              Analizando stock muerto...
            </div>
          ) : deadStock ? (
            <div className="space-y-6">
              {/* Summary */}
              <div className="glass-effect p-6 rounded-2xl">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold">{deadStock.summary.total_items} Artículos</h3>
                    <p className="text-gray-400">Sin movimiento en {deadStock.summary.days_threshold} días</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-red-400">${deadStock.summary.total_value.toLocaleString()}</p>
                    <p className="text-sm text-gray-400">Valor total inmovilizado</p>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="glass-effect p-6 rounded-2xl">
                <h3 className="text-xl font-semibold mb-4">Detalle de Stock Muerto</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left py-3 px-4 text-gray-400 font-medium">Código</th>
                        <th className="text-left py-3 px-4 text-gray-400 font-medium">Descripción</th>
                        <th className="text-left py-3 px-4 text-gray-400 font-medium">Almacén</th>
                        <th className="text-right py-3 px-4 text-gray-400 font-medium">Cantidad</th>
                        <th className="text-right py-3 px-4 text-gray-400 font-medium">Valor Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deadStock.items.slice(0, 15).map((item, index) => (
                        <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                          <td className="py-3 px-4 font-mono text-sm">{item.article_code}</td>
                          <td className="py-3 px-4">{item.description}</td>
                          <td className="py-3 px-4">{item.warehouse_id}</td>
                          <td className="py-3 px-4 text-right">{item.quantity}</td>
                          <td className="py-3 px-4 text-right text-red-400 font-semibold">
                            ${item.total_value.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}
        </TabsContent>

        {/* Supplier Scorecard Tab */}
        <TabsContent value="supplier" className="mt-6" data-testid="supplier-content">
          {loading.supplier ? (
            <div className="glass-effect p-12 rounded-2xl text-center text-gray-400 animate-pulse">
              Evaluando proveedores...
            </div>
          ) : supplierScorecard ? (
            <div className="space-y-6">
              {/* Summary */}
              <div className="glass-effect p-6 rounded-2xl">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold">{supplierScorecard.summary.total_suppliers} Proveedores</h3>
                    <p className="text-gray-400">En base de datos</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-green-400">{supplierScorecard.summary.average_score}</p>
                    <p className="text-sm text-gray-400">Score promedio</p>
                  </div>
                </div>
              </div>

              {/* Chart */}
              <div className="glass-effect p-6 rounded-2xl">
                <h3 className="text-xl font-semibold mb-6">Rendimiento de Proveedores</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={supplierScorecard.suppliers}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                    <XAxis dataKey="supplier_name" stroke="#9ca3af" angle={-45} textAnchor="end" height={100} />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1a2234',
                        border: '1px solid #2d3748',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="overall_score" fill="#64A70B" name="Score General" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Suppliers Table */}
              <div className="glass-effect p-6 rounded-2xl">
                <h3 className="text-xl font-semibold mb-4">Detalle de Proveedores</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left py-3 px-4 text-gray-400 font-medium">Proveedor</th>
                        <th className="text-right py-3 px-4 text-gray-400 font-medium">Pedidos</th>
                        <th className="text-right py-3 px-4 text-gray-400 font-medium">On-Time %</th>
                        <th className="text-right py-3 px-4 text-gray-400 font-medium">Score</th>
                        <th className="text-center py-3 px-4 text-gray-400 font-medium">Rendimiento</th>
                      </tr>
                    </thead>
                    <tbody>
                      {supplierScorecard.suppliers.map((supplier, index) => (
                        <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                          <td className="py-3 px-4 font-medium">{supplier.supplier_name}</td>
                          <td className="py-3 px-4 text-right">{supplier.total_orders}</td>
                          <td className="py-3 px-4 text-right">{supplier.on_time_rate}%</td>
                          <td className="py-3 px-4 text-right font-bold text-[#64A70B]">{supplier.overall_score}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${getPerformanceColor(supplier.performance)}`}>
                              {supplier.performance}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Analysis;