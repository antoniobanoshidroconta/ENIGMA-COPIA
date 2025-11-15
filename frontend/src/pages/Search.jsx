import React, { useState } from "react";
import axios from "axios";
import { Search as SearchIcon, Loader2 } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Search = () => {
  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState("all");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const response = await axios.get(
        `${BACKEND_URL}/api/search?query=${encodeURIComponent(query)}&search_type=${searchType}`
      );
      setResults(response.data.data);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 fade-in" data-testid="search-page">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2" data-testid="search-title">Búsqueda</h1>
        <p className="text-gray-400">Buscar en artículos, pedidos y órdenes</p>
      </div>

      {/* Search Bar */}
      <div className="glass-effect p-6 rounded-2xl">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <SearchIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por código, nombre, descripción..."
                className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-12 pr-4 py-4 focus:outline-none focus:ring-2 focus:ring-[#64A70B] text-white placeholder-gray-500"
                data-testid="search-input"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-[#003E51] to-[#64A70B] px-8 py-4 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
              data-testid="search-btn"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : <SearchIcon size={20} />}
              Buscar
            </button>
          </div>

          {/* Search Type */}
          <div className="flex gap-2">
            {[
              { value: "all", label: "Todo" },
              { value: "articles", label: "Artículos" },
              { value: "orders", label: "Pedidos" },
              { value: "manufacturing", label: "Fabricación" },
            ].map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => setSearchType(type.value)}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  searchType === type.value
                    ? "bg-gradient-to-r from-[#003E51] to-[#64A70B] text-white"
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                }`}
                data-testid={`filter-${type.value}`}
              >
                {type.label}
              </button>
            ))}
          </div>
        </form>
      </div>

      {/* Results */}
      {results && (
        <div className="glass-effect p-6 rounded-2xl" data-testid="search-results">
          <div className="mb-6">
            <h2 className="text-2xl font-bold">Resultados de Búsqueda</h2>
            <p className="text-gray-400 mt-1">
              {results.total_results} resultados encontrados para "{results.query}"
            </p>
          </div>

          <Accordion type="single" collapsible className="space-y-4">
            {/* Articles */}
            {results.results.articles && results.results.articles.length > 0 && (
              <AccordionItem value="articles" className="border border-gray-800 rounded-xl overflow-hidden">
                <AccordionTrigger className="px-6 py-4 hover:bg-gray-800/50" data-testid="accordion-articles">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-semibold">Artículos</span>
                    <span className="bg-[#64A70B] text-white px-3 py-1 rounded-full text-xs font-bold">
                      {results.results.articles.length}
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-4">
                  <div className="space-y-2">
                    {results.results.articles.map((article, index) => (
                      <div
                        key={index}
                        className="bg-gray-800/50 p-4 rounded-lg hover:bg-gray-800 transition-colors"
                        data-testid={`article-${index}`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-semibold">{article.article_code}</p>
                            <p className="text-sm text-gray-400 mt-1">{article.description}</p>
                          </div>
                          <span className="text-[#64A70B] font-bold">${article.unit_price}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* Sales Orders */}
            {results.results.sales_orders && results.results.sales_orders.length > 0 && (
              <AccordionItem value="sales" className="border border-gray-800 rounded-xl overflow-hidden">
                <AccordionTrigger className="px-6 py-4 hover:bg-gray-800/50" data-testid="accordion-sales">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-semibold">Pedidos de Venta</span>
                    <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                      {results.results.sales_orders.length}
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-4">
                  <div className="space-y-2">
                    {results.results.sales_orders.map((order, index) => (
                      <div
                        key={index}
                        className="bg-gray-800/50 p-4 rounded-lg hover:bg-gray-800 transition-colors"
                        data-testid={`sales-order-${index}`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-semibold">{order.order_id}</p>
                            <p className="text-sm text-gray-400 mt-1">{order.customer_name}</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            order.status === "DELIVERED" ? "bg-green-500" : "bg-yellow-500"
                          }`}>
                            {order.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* Purchase Orders */}
            {results.results.purchase_orders && results.results.purchase_orders.length > 0 && (
              <AccordionItem value="purchases" className="border border-gray-800 rounded-xl overflow-hidden">
                <AccordionTrigger className="px-6 py-4 hover:bg-gray-800/50" data-testid="accordion-purchases">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-semibold">Pedidos de Compra</span>
                    <span className="bg-purple-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                      {results.results.purchase_orders.length}
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-4">
                  <div className="space-y-2">
                    {results.results.purchase_orders.map((order, index) => (
                      <div
                        key={index}
                        className="bg-gray-800/50 p-4 rounded-lg hover:bg-gray-800 transition-colors"
                        data-testid={`purchase-order-${index}`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-semibold">{order.order_id}</p>
                            <p className="text-sm text-gray-400 mt-1">{order.supplier_name}</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            order.status === "RECEIVED" ? "bg-green-500" : "bg-yellow-500"
                          }`}>
                            {order.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* Manufacturing Orders */}
            {results.results.manufacturing_orders && results.results.manufacturing_orders.length > 0 && (
              <AccordionItem value="manufacturing" className="border border-gray-800 rounded-xl overflow-hidden">
                <AccordionTrigger className="px-6 py-4 hover:bg-gray-800/50" data-testid="accordion-manufacturing">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-semibold">Órdenes de Fabricación</span>
                    <span className="bg-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                      {results.results.manufacturing_orders.length}
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-4">
                  <div className="space-y-2">
                    {results.results.manufacturing_orders.map((order, index) => (
                      <div
                        key={index}
                        className="bg-gray-800/50 p-4 rounded-lg hover:bg-gray-800 transition-colors"
                        data-testid={`mfg-order-${index}`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-semibold">{order.fab_order_id}</p>
                            <p className="text-sm text-gray-400 mt-1">{order.description}</p>
                          </div>
                          <div className="text-right">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                              order.status === "COMPLETED" ? "bg-green-500" : "bg-blue-500"
                            }`}>
                              {order.status}
                            </span>
                            <p className="text-xs text-gray-400 mt-1">{order.progress}% completado</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}
          </Accordion>

          {results.total_results === 0 && (
            <div className="text-center py-12 text-gray-400">
              No se encontraron resultados para tu búsqueda
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Search;