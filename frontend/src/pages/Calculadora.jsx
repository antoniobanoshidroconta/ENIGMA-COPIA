import React, { useState, useEffect } from "react";
import axios from "axios";
import { Calculator, AlertCircle, CheckCircle, Search, TrendingUp, Package, Upload, FileText, Download } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Calculadora = () => {
  const [activeTab, setActiveTab] = useState("simulation"); // "simulation" o "csv"
  const [articles, setArticles] = useState([]);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [quantity, setQuantity] = useState(100);
  const [simulation, setSimulation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Estados para CSV
  const [csvFile, setCsvFile] = useState(null);
  const [csvAnalysis, setCsvAnalysis] = useState(null);
  const [csvLoading, setCsvLoading] = useState(false);

  useEffect(() => {
    fetchArticles();
  }, []);

  const fetchArticles = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/calculator/articles`);
      setArticles(response.data.data.articles);
    } catch (error) {
      console.error("Error fetching articles:", error);
    }
  };

  const handleSimulate = async () => {
    if (!selectedArticle) {
      alert("Por favor selecciona un artículo");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${BACKEND_URL}/api/calculator/simulate`, {
        article_id: selectedArticle.IDArticle,
        quantity: parseFloat(quantity)
      });
      setSimulation(response.data.data.simulation);
    } catch (error) {
      console.error("Error simulating production:", error);
      alert("Error al simular producción");
    } finally {
      setLoading(false);
    }
  };

  const handleCsvUpload = (event) => {
    const file = event.target.files[0];
    if (file && file.type === "text/csv") {
      setCsvFile(file);
    } else {
      alert("Por favor selecciona un archivo CSV válido");
    }
  };

  const handleCsvAnalyze = async () => {
    if (!csvFile) {
      alert("Por favor selecciona un archivo CSV");
      return;
    }

    setCsvLoading(true);
    const formData = new FormData();
    formData.append("file", csvFile);

    try {
      const response = await axios.post(`${BACKEND_URL}/api/calculator/analyze_csv`, formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
      setCsvAnalysis(response.data.data);
    } catch (error) {
      console.error("Error analyzing CSV:", error);
      alert(error.response?.data?.detail || "Error al analizar CSV");
    } finally {
      setCsvLoading(false);
    }
  };

  const downloadCsvTemplate = () => {
    const csvContent = "CodArticle,Quantity\nART001,100\nART002,50\n";
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plantilla_materiales.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const filteredArticles = articles.filter(a =>
    a.CodArticle.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.Description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2">Calculadora de Materiales</h1>
        <p className="text-gray-400">Simula producción o analiza disponibilidad desde CSV</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-700 pb-2">
        <button
          onClick={() => setActiveTab("simulation")}
          className={`px-6 py-2 rounded-t-lg font-semibold transition-all ${
            activeTab === "simulation"
              ? "bg-blue-600 text-white"
              : "bg-gray-800 text-gray-400 hover:bg-gray-700"
          }`}
        >
          <Calculator className="inline mr-2" size={18} />
          Simulación de Producción
        </button>
        <button
          onClick={() => setActiveTab("csv")}
          className={`px-6 py-2 rounded-t-lg font-semibold transition-all ${
            activeTab === "csv"
              ? "bg-blue-600 text-white"
              : "bg-gray-800 text-gray-400 hover:bg-gray-700"
          }`}
        >
          <Upload className="inline mr-2" size={18} />
          Análisis CSV
        </button>
      </div>

      {/* Tab: Simulación */}
      {activeTab === "simulation" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <div className="space-y-4">
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Search size={20} className="text-blue-400" />
              Seleccionar Artículo
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Buscar Artículo</label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Código o descripción..."
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2">
                {filteredArticles.slice(0, 10).map((article) => (
                  <div
                    key={article.IDArticle}
                    onClick={() => setSelectedArticle(article)}
                    className={`p-3 rounded-lg cursor-pointer transition-all ${
                      selectedArticle?.IDArticle === article.IDArticle
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                    }`}
                  >
                    <div className="font-mono font-semibold text-sm">{article.CodArticle}</div>
                    <div className="text-xs opacity-80">{article.Description}</div>
                  </div>
                ))}
              </div>

              {selectedArticle && (
                <div className="bg-blue-900/30 border border-blue-700/50 rounded-lg p-4">
                  <div className="text-sm text-gray-400 mb-1">Artículo Seleccionado:</div>
                  <div className="font-mono font-bold text-blue-400">{selectedArticle.CodArticle}</div>
                  <div className="text-sm text-gray-300 mt-1">{selectedArticle.Description}</div>
                </div>
              )}

              <div>
                <label className="block text-sm text-gray-400 mb-2">Cantidad a Fabricar</label>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  min="1"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                onClick={handleSimulate}
                disabled={!selectedArticle || loading}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-600 disabled:to-gray-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all"
              >
                <Calculator size={20} />
                {loading ? 'Simulando...' : 'Simular Producción'}
              </button>
            </div>
          </div>
        </div>

        {/* Results Section */}
        <div>
          {simulation ? (
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-6 space-y-4">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                {simulation.Feasible ? (
                  <CheckCircle size={20} className="text-green-400" />
                ) : (
                  <AlertCircle size={20} className="text-red-400" />
                )}
                Resultado de Simulación
              </h2>

              {/* Feasibility Status */}
              <div className={`p-4 rounded-lg border-2 ${
                simulation.Feasible
                  ? 'bg-green-900/30 border-green-600'
                  : 'bg-red-900/30 border-red-600'
              }`}>
                <div className="text-lg font-bold">
                  {simulation.Feasible ? '✅ Producción FACTIBLE' : '❌ Producción NO FACTIBLE'}
                </div>
                <div className="text-sm text-gray-300 mt-1">
                  Cantidad solicitada: {simulation.RequestedQuantity} unidades
                </div>
              </div>

              {/* Cost and Time */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <div className="text-sm text-gray-400">Coste Estimado</div>
                  <div className="text-xl font-bold text-white mt-1">
                    {new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(simulation.EstimatedCost)}
                  </div>
                </div>

                <div className="bg-gray-700/50 rounded-lg p-4">
                  <div className="text-sm text-gray-400">Tiempo Estimado</div>
                  <div className="text-xl font-bold text-white mt-1">
                    {simulation.EstimatedTime} {simulation.TimeUnit === 'HOURS' ? 'horas' : 'días'}
                  </div>
                </div>
              </div>

              {/* Materials Required */}
              {simulation.MaterialsRequired && simulation.MaterialsRequired.length > 0 && (
                <div>
                  <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                    <Package size={18} />
                    Materiales Necesarios
                  </h3>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {simulation.MaterialsRequired.map((material, index) => (
                      <div key={index} className="bg-gray-700/50 rounded-lg p-3">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="font-mono text-sm text-blue-400">{material.IDArticle}</div>
                            <div className="text-xs text-gray-400">{material.Description}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-semibold text-white">Necesario: {material.QuantityNeeded}</div>
                            <div className="text-xs text-gray-400">Disponible: {material.QuantityAvailable}</div>
                            {material.Shortage > 0 && (
                              <div className="text-xs text-red-400 font-semibold">Falta: {material.Shortage}</div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bottlenecks */}
              {simulation.Bottlenecks && simulation.Bottlenecks.length > 0 && (
                <div className="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-4">
                  <h3 className="font-bold text-yellow-400 mb-2">Cuellos de Botella</h3>
                  <ul className="list-disc list-inside space-y-1">
                    {simulation.Bottlenecks.map((bottleneck, index) => (
                      <li key={index} className="text-sm text-gray-300">{bottleneck}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Recommended Actions */}
              {simulation.RecommendedActions && simulation.RecommendedActions.length > 0 && (
                <div className="bg-blue-900/20 border border-blue-700/50 rounded-lg p-4">
                  <h3 className="font-bold text-blue-400 mb-2">Acciones Recomendadas</h3>
                  <ul className="list-disc list-inside space-y-1">
                    {simulation.RecommendedActions.map((action, index) => (
                      <li key={index} className="text-sm text-gray-300">{action}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-12 text-center">
              <TrendingUp size={48} className="mx-auto text-gray-600 mb-4" />
              <p className="text-gray-400 text-lg">Selecciona un artículo y cantidad</p>
              <p className="text-gray-500 text-sm mt-2">Haz clic en "Simular Producción" para ver los resultados</p>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Tab: CSV Analysis */}
      {activeTab === "csv" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload Section */}
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Upload size={20} className="text-blue-400" />
                Cargar Archivo CSV
              </h2>

              <div className="space-y-4">
                <div className="bg-blue-900/20 border border-blue-700/50 rounded-lg p-4">
                  <p className="text-sm text-gray-300 mb-2">
                    <FileText className="inline mr-1" size={16} />
                    El archivo CSV debe contener las columnas:
                  </p>
                  <ul className="list-disc list-inside text-sm text-gray-400 ml-4">
                    <li><strong>CodArticle</strong>: Código del artículo</li>
                    <li><strong>Quantity</strong>: Cantidad necesaria</li>
                  </ul>
                </div>

                <button
                  onClick={downloadCsvTemplate}
                  className="w-full bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-all"
                >
                  <Download size={18} />
                  Descargar Plantilla CSV
                </button>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Seleccionar Archivo</label>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleCsvUpload}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
                  />
                  {csvFile && (
                    <p className="text-sm text-green-400 mt-2">✓ {csvFile.name}</p>
                  )}
                </div>

                <button
                  onClick={handleCsvAnalyze}
                  disabled={!csvFile || csvLoading}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-600 disabled:to-gray-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all"
                >
                  <Calculator size={20} />
                  {csvLoading ? 'Analizando...' : 'Analizar Disponibilidad'}
                </button>
              </div>
            </div>
          </div>

          {/* Results Section */}
          <div>
            {csvAnalysis ? (
              <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-6 space-y-4">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <CheckCircle size={20} className="text-green-400" />
                  Resultado del Análisis
                </h2>

                {/* Summary Cards */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-blue-900/30 border border-blue-700/50 rounded-lg p-3">
                    <div className="text-sm text-gray-400">Total Artículos</div>
                    <div className="text-2xl font-bold text-white">{csvAnalysis.summary.total_items}</div>
                  </div>
                  <div className="bg-green-900/30 border border-green-700/50 rounded-lg p-3">
                    <div className="text-sm text-gray-400">Suficientes</div>
                    <div className="text-2xl font-bold text-green-400">{csvAnalysis.summary.items_sufficient}</div>
                  </div>
                  <div className="bg-red-900/30 border border-red-700/50 rounded-lg p-3">
                    <div className="text-sm text-gray-400">Déficit</div>
                    <div className="text-2xl font-bold text-red-400">{csvAnalysis.summary.items_with_deficit}</div>
                  </div>
                  <div className="bg-yellow-900/30 border border-yellow-700/50 rounded-lg p-3">
                    <div className="text-sm text-gray-400">No Encontrados</div>
                    <div className="text-2xl font-bold text-yellow-400">{csvAnalysis.summary.items_not_found}</div>
                  </div>
                </div>

                {/* Results Table */}
                <div className="max-h-96 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-gray-800 border-b border-gray-700">
                      <tr>
                        <th className="text-left p-2 text-gray-400">Código</th>
                        <th className="text-right p-2 text-gray-400">Necesario</th>
                        <th className="text-right p-2 text-gray-400">Disponible</th>
                        <th className="text-right p-2 text-gray-400">Déficit</th>
                        <th className="text-center p-2 text-gray-400">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {csvAnalysis.results.map((result, index) => (
                        <tr key={index} className="border-b border-gray-700/50 hover:bg-gray-700/30">
                          <td className="p-2">
                            <div className="font-mono text-blue-400">{result.CodArticle}</div>
                            {result.Description && (
                              <div className="text-xs text-gray-500">{result.Description}</div>
                            )}
                          </td>
                          <td className="p-2 text-right text-white">{result.RequestedQuantity?.toFixed(2) || '-'}</td>
                          <td className="p-2 text-right">
                            {result.TotalAvailable !== undefined ? (
                              <span className={result.TotalAvailable >= result.RequestedQuantity ? 'text-green-400' : 'text-orange-400'}>
                                {result.TotalAvailable.toFixed(2)}
                              </span>
                            ) : '-'}
                          </td>
                          <td className="p-2 text-right">
                            {result.Deficit !== undefined && result.Deficit > 0 ? (
                              <span className="text-red-400 font-semibold">{result.Deficit.toFixed(2)}</span>
                            ) : (
                              <span className="text-gray-500">-</span>
                            )}
                          </td>
                          <td className="p-2 text-center">
                            {result.Status === "SUFFICIENT" && (
                              <span className="px-2 py-1 bg-green-900/30 text-green-400 rounded text-xs">✓ OK</span>
                            )}
                            {result.Status === "DEFICIT" && (
                              <span className="px-2 py-1 bg-red-900/30 text-red-400 rounded text-xs">⚠ Falta</span>
                            )}
                            {result.Status === "NOT_FOUND" && (
                              <span className="px-2 py-1 bg-yellow-900/30 text-yellow-400 rounded text-xs">? N/D</span>
                            )}
                            {result.Status === "ERROR" && (
                              <span className="px-2 py-1 bg-gray-700 text-gray-400 rounded text-xs">Error</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Details breakdown */}
                <div className="text-xs text-gray-400 mt-2 space-y-1">
                  <p><strong>Disponible</strong> = Stock Actual + Compras Entrantes - Consumo Fabricación</p>
                  <p className="text-gray-500">Análisis realizado: {new Date(csvAnalysis.summary.analysis_date).toLocaleString('es-ES')}</p>
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-12 text-center">
                <FileText size={48} className="mx-auto text-gray-600 mb-4" />
                <p className="text-gray-400 text-lg">Carga un archivo CSV</p>
                <p className="text-gray-500 text-sm mt-2">Analizaremos la disponibilidad de materiales</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Calculadora;