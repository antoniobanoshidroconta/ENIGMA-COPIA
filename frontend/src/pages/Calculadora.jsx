import React, { useState } from "react";
import axios from "axios";
import { Calculator, Search, CheckCircle, XCircle, AlertTriangle, Package } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Calculadora = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [feasibilityResult, setFeasibilityResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!searchQuery || searchQuery.length < 2) return;
    
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/calculator/search`, {
        params: { query: searchQuery }
      });
      setSearchResults(response.data.data.results);
    } catch (error) {
      console.error("Error searching:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCalculate = async () => {
    if (!selectedArticle || quantity < 1) return;
    
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/calculator/feasibility`, {
        params: {
          article_code: selectedArticle.article_code,
          quantity: quantity
        }
      });
      setFeasibilityResult(response.data.data);
    } catch (error) {
      console.error("Error calculating feasibility:", error);
    } finally {
      setLoading(false);
    }
  };

  const selectArticle = (article) => {
    setSelectedArticle(article);
    setSearchResults([]);
    setSearchQuery("");
    setFeasibilityResult(null);
  };

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2">Calculadora de Factibilidad</h1>
        <p className="text-gray-400">Verifica si puedes fabricar un producto con el stock actual</p>
      </div>

      {/* Search Section */}
      <div className="glass-effect p-6 rounded-2xl">
        <h2 className="text-2xl font-bold mb-4">1. Buscar Artículo</h2>
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="Buscar por código o descripción..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSearch()}
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white"
          />
          <button
            onClick={handleSearch}
            disabled={loading || searchQuery.length < 2}
            className="flex items-center gap-2 bg-[#64A70B] px-6 py-3 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            <Search size={20} />
            Buscar
          </button>
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="mt-4 space-y-2">
            {searchResults.map((article) => (
              <div
                key={article.article_code}
                onClick={() => selectArticle(article)}
                className="p-4 bg-gray-800/50 rounded-lg cursor-pointer hover:bg-gray-800 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono font-semibold">{article.article_code}</p>
                    <p className="text-sm text-gray-400">{article.description}</p>
                  </div>
                  {article.has_structure ? (
                    <span className="text-green-400 text-sm">Tiene estructura</span>
                  ) : (
                    <span className="text-gray-500 text-sm">Sin estructura</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Selected Article */}
      {selectedArticle && (
        <div className="glass-effect p-6 rounded-2xl border-l-4 border-[#64A70B]">
          <h2 className="text-2xl font-bold mb-4">2. Artículo Seleccionado</h2>
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-mono text-xl font-semibold">{selectedArticle.article_code}</p>
              <p className="text-gray-400">{selectedArticle.description}</p>
            </div>
            <button
              onClick={() => {
                setSelectedArticle(null);
                setFeasibilityResult(null);
              }}
              className="text-gray-400 hover:text-white"
            >
              ✕
            </button>
          </div>

          {/* Quantity Input */}
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="block text-sm font-semibold mb-2">Cantidad a Fabricar:</label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white"
              />
            </div>
            <button
              onClick={handleCalculate}
              disabled={loading}
              className="flex items-center gap-2 bg-gradient-to-r from-[#003E51] to-[#64A70B] px-6 py-3 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <Calculator size={20} />
              Calcular Factibilidad
            </button>
          </div>
        </div>
      )}

      {/* Feasibility Result */}
      {feasibilityResult && (
        <div className={`glass-effect p-6 rounded-2xl border-l-4 ${
          feasibilityResult.feasible ? "border-green-500" : "border-red-500"
        }`}>
          <div className="flex items-center gap-3 mb-4">
            {feasibilityResult.feasible ? (
              <>
                <CheckCircle className="text-green-400" size={32} />
                <div>
                  <h2 className="text-2xl font-bold text-green-400">¡Factible!</h2>
                  <p className="text-gray-400">{feasibilityResult.reason}</p>
                </div>
              </>
            ) : (
              <>
                <XCircle className="text-red-400" size={32} />
                <div>
                  <h2 className="text-2xl font-bold text-red-400">No Factible</h2>
                  <p className="text-gray-400">{feasibilityResult.reason}</p>
                </div>
              </>
            )}
          </div>

          {/* Missing Materials */}
          {!feasibilityResult.feasible && feasibilityResult.missing_materials?.length > 0 && (
            <div className="mt-4">
              <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                <AlertTriangle className="text-orange-400" size={20} />
                Materiales Faltantes:
              </h3>
              <div className="space-y-2">
                {feasibilityResult.missing_materials.map((mat, idx) => (
                  <div key={idx} className="bg-red-500/10 p-4 rounded-lg border border-red-500/30">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono font-semibold">{mat.material_id}</span>
                      <span className="text-red-400 font-semibold">
                        Faltan: {mat.missing.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-400 mb-2">{mat.description}</p>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Necesario:</span>
                        <span className="ml-2 font-semibold">{mat.required.toFixed(2)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Disponible:</span>
                        <span className="ml-2 font-semibold">{mat.available.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Instructions */}
      <div className="glass-effect p-4 rounded-xl border-l-4 border-blue-500">
        <p className="text-sm text-gray-300">
          💡 <strong>Cómo usar:</strong> Busca un artículo por código o descripción, selecciónalo, 
          indica la cantidad que deseas fabricar y haz click en "Calcular Factibilidad". El sistema 
          verificará si tienes todos los materiales necesarios considerando el balance actual.
        </p>
      </div>
    </div>
  );
};

export default Calculadora;
