import React, { useState, useEffect } from "react";
import axios from "axios";
import { Package, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Minus, Sparkles } from "lucide-react";
import SortableTable from "../components/SortableTable";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const StockBalance = () => {
  const [balanceData, setBalanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAiProposal, setShowAiProposal] = useState(false);
  const [aiProposal, setAiProposal] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [attribute1Filter, setAttribute1Filter] = useState("");
  const [attribute2Filter, setAttribute2Filter] = useState("");
  const [attribute3Filter, setAttribute3Filter] = useState("");
  const [attributes, setAttributes] = useState({ attribute1: [], attribute2: [], attribute3: [] });
  const [stats, setStats] = useState({
    total: 0,
    sufficient: 0,
    warning: 0,
    critical: 0,
  });

  useEffect(() => {
    fetchAttributes();
  }, []);

  useEffect(() => {
    fetchBalanceData();
  }, [attribute1Filter, attribute2Filter, attribute3Filter]);

  const fetchAttributes = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/stock/attributes`);
      setAttributes(response.data.data);
    } catch (error) {
      console.error("Error fetching attributes:", error);
    }
  };

  const fetchBalanceData = async () => {
    setLoading(true);
    try {
      // Construir URL con filtros
      let url = `${BACKEND_URL}/api/stock`;
      const params = new URLSearchParams();
      if (attribute1Filter) params.append('attribute1', attribute1Filter);
      if (attribute2Filter) params.append('attribute2', attribute2Filter);
      if (attribute3Filter) params.append('attribute3', attribute3Filter);
      if (params.toString()) url += `?${params.toString()}`;
      
      const stockRes = await axios.get(url);
      const stockData = stockRes.data.data.stock || [];

      // Generar datos mock temporales
      const stockLevels = Array.from({ length: 20 }, (_, i) => ({
        article_id: `ART${String(i + 1).padStart(4, '0')}`,
        article_code: `PRD-${String(i + 1).padStart(4, '0')}`,
        description: `Producto ${i + 1}`,
        current_stock: Math.floor(Math.random() * 200),
        safety_stock: 50 + Math.floor(Math.random() * 50)
      }));
      const salesOrders = ordersRes.data.data || [];
      const manufacturingOrders = kpisRes.data.data.manufacturing_orders || [];

      // Calcular balance para cada artículo
      const balances = stockLevels.map((stock) => {
        // Stock actual
        const currentStock = stock.current_stock || 0;

        // Pedidos de compra pendientes (simular - en producción vendría de API)
        const purchaseOrders = Math.floor(Math.random() * 50);

        // Pedidos de venta pendientes (sumar cantidades de líneas pendientes)
        const salesPending = salesOrders
          .filter(order => order.status !== "DELIVERED" && order.status !== "CANCELLED")
          .reduce((sum, order) => {
            const orderLines = order.lines || [];
            const articleLines = orderLines.filter(line => line.article_id === stock.article_id);
            return sum + articleLines.reduce((lineSum, line) => lineSum + (line.quantity - (line.shipped_qty || 0)), 0);
          }, 0);

        // Consumo de fabricación (de órdenes de fabricación)
        const productionConsumption = manufacturingOrders
          .filter(order => order.article_id === stock.article_id && order.status !== "COMPLETED")
          .reduce((sum, order) => sum + (order.quantity - (order.produced_qty || 0)), 0);

        // Stock mínimo
        const minStock = stock.safety_stock || 0;

        // Cálculo del balance
        const balance = currentStock + purchaseOrders - salesPending - productionConsumption - minStock;

        // Determinar estado
        let status = "sufficient";
        if (balance < 0) {
          status = "critical";
        } else if (balance < minStock * 0.2) {
          status = "warning";
        }

        return {
          ...stock,
          purchaseOrders,
          salesPending,
          productionConsumption,
          minStock,
          balance,
          status,
          id: stock.article_id
        };
      });

      // Calcular estadísticas
      const newStats = {
        total: balances.length,
        sufficient: balances.filter(b => b.status === "sufficient").length,
        warning: balances.filter(b => b.status === "warning").length,
        critical: balances.filter(b => b.status === "critical").length,
      };

      setBalanceData(balances);
      setStats(newStats);
    } catch (error) {
      console.error("Error fetching balance data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAiProposal = async () => {
    setLoadingAi(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/stock/ai_purchase_proposal`);
      if (response.data.success) {
        setAiProposal(response.data.data);
        setShowAiProposal(true);
      }
    } catch (error) {
      console.error("Error fetching AI proposal:", error);
      alert("Error al generar propuesta de compra con IA");
    } finally {
      setLoadingAi(false);
    }
  };


  const getStatusBadge = (status) => {
    const config = {
      sufficient: {
        icon: CheckCircle,
        color: "bg-green-500/20 text-green-400",
        label: "Suficiente",
      },
      warning: {
        icon: AlertTriangle,
        color: "bg-yellow-500/20 text-yellow-400",
        label: "Advertencia",
      },
      critical: {
        icon: AlertTriangle,
        color: "bg-red-500/20 text-red-400",
        label: "Crítico",
      },
    };

    const { icon: Icon, color, label } = config[status] || config.sufficient;

    return (
      <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs ${color}`}>
        <Icon size={14} />
        {label}
      </span>
    );
  };

  const getBalanceBadge = (balance) => {
    if (balance >= 0) {
      return <span className="text-green-400 font-semibold">+{balance}</span>;
    }
    return <span className="text-red-400 font-semibold">{balance}</span>;
  };

  const columns = [
    {
      key: "article_code",
      label: "Código",
      sortable: true,
      filterable: true,
    },
    {
      key: "description",
      label: "Descripción",
      sortable: true,
      filterable: true,
    },
    {
      key: "current_stock",
      label: "Stock Actual",
      sortable: true,
      filterable: false,
      render: (value) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "purchaseOrders",
      label: "+ Compras",
      sortable: true,
      filterable: false,
      render: (value) => (
        <span className="flex items-center gap-1 text-green-400">
          <TrendingUp size={14} />
          {value}
        </span>
      ),
    },
    {
      key: "salesPending",
      label: "- Ventas",
      sortable: true,
      filterable: false,
      render: (value) => (
        <span className="flex items-center gap-1 text-orange-400">
          <TrendingDown size={14} />
          {value}
        </span>
      ),
    },
    {
      key: "productionConsumption",
      label: "- Fabricación",
      sortable: true,
      filterable: false,
      render: (value) => (
        <span className="flex items-center gap-1 text-purple-400">
          <Minus size={14} />
          {value}
        </span>
      ),
    },
    {
      key: "minStock",
      label: "Stock Mínimo",
      sortable: true,
      filterable: false,
      render: (value) => <span className="text-gray-400">{value}</span>,
    },
    {
      key: "balance",
      label: "Balance",
      sortable: true,
      filterable: false,
      render: (value) => getBalanceBadge(value),
    },
    {
      key: "status",
      label: "Estado",
      sortable: true,
      filterable: false,
      render: (value) => getStatusBadge(value),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">
          Calculando balance de stock...
        </div>
      </div>
    );
  }

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      console.log("Archivo seleccionado:", file.name);
      alert("Funcionalidad de carga CSV pendiente de implementación. Preparado para SQL.");
    }
  };

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold mb-2">Balance de Stock</h1>
          <p className="text-gray-400">
            Stock actual + compras - ventas - fabricación - stock mínimo
          </p>
        </div>
        
        <div className="flex gap-3">
          <button
            onClick={fetchAiProposal}
            disabled={loadingAi}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-4 py-2 rounded-lg transition-all disabled:opacity-50"
          >
            <Sparkles size={18} />
            <span className="font-medium">{loadingAi ? "Generando..." : "Propuesta IA"}</span>
          </button>
          
          <label className="cursor-pointer">
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-4 py-2 rounded-lg transition-all">
              <Package size={18} />
              <span className="font-medium">Cargar CSV/Excel</span>
            </div>
          </label>
        </div>
      </div>

      {/* Formula Card */}
      <div className="glass-effect p-6 rounded-2xl border-l-4 border-[#64A70B]">
        <h3 className="text-lg font-semibold mb-3">Fórmula de Cálculo</h3>
        <div className="text-gray-300 font-mono text-sm bg-gray-900 p-4 rounded-lg">
          Balance = <span className="text-blue-400">Stock Actual</span> +{" "}
          <span className="text-green-400">Pedidos Compra Pendientes</span> -{" "}
          <span className="text-orange-400">Pedidos Venta Pendientes</span> -{" "}
          <span className="text-purple-400">Consumos Fabricación</span> -{" "}
          <span className="text-gray-400">Stock Mínimo</span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Package className="text-[#64A70B]" size={24} />
            <div>
              <p className="text-2xl font-bold">{stats.total}</p>
              <p className="text-sm text-gray-400">Total Artículos</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <CheckCircle className="text-green-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{stats.sufficient}</p>
              <p className="text-sm text-gray-400">Stock Suficiente</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-yellow-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{stats.warning}</p>
              <p className="text-sm text-gray-400">Advertencia</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-red-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{stats.critical}</p>
              <p className="text-sm text-gray-400">Crítico</p>
            </div>
          </div>
        </div>
      </div>

      {/* Balance Table */}
      <div className="glass-effect p-6 rounded-2xl">
        <h2 className="text-2xl font-bold mb-6">Balance Detallado</h2>
        <SortableTable
          data={balanceData}
          columns={columns}
          rowTestId="balance-row"
        />
      </div>

      {/* Modal de Propuesta IA */}
      {showAiProposal && aiProposal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setShowAiProposal(false)}>
          <div className="glass-effect p-6 rounded-2xl max-w-3xl w-full max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Sparkles className="text-purple-400" size={28} />
                <h3 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                  Propuesta de Compra con IA
                </h3>
              </div>
              <button
                onClick={() => setShowAiProposal(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-sm text-gray-400">Artículos Analizados</p>
                    <p className="text-2xl font-bold text-white">{aiProposal.items_analyzed}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Requieren Compra</p>
                    <p className="text-2xl font-bold text-orange-400">{aiProposal.items_requiring_purchase}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Artículos Críticos</p>
                    <p className="text-2xl font-bold text-red-400">{aiProposal.critical_items?.length || 0}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-800/50 rounded-lg p-6">
                <h4 className="text-lg font-semibold mb-3 text-[#64A70B]">Análisis y Recomendaciones</h4>
                <div className="prose prose-invert max-w-none">
                  <pre className="whitespace-pre-wrap text-sm text-gray-300 font-sans">{aiProposal.proposal}</pre>
                </div>
              </div>

              {aiProposal.critical_items && aiProposal.critical_items.length > 0 && (
                <div className="bg-gray-800/50 rounded-lg p-6">
                  <h4 className="text-lg font-semibold mb-3 text-red-400">Artículos Críticos</h4>
                  <div className="space-y-2">
                    {aiProposal.critical_items.map((item, index) => (
                      <div key={index} className="flex items-center justify-between border-b border-gray-700 pb-2">
                        <div>
                          <p className="font-mono text-sm text-blue-400">{item.article_code}</p>
                          <p className="text-xs text-gray-400">{item.description}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-white">Stock: {item.current_stock} / Min: {item.minimum_stock}</p>
                          <p className="text-xs text-red-400">Déficit: {item.deficit} unidades</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  onClick={() => setShowAiProposal(false)}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-90 text-white px-6 py-2 rounded-lg transition-opacity"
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

export default StockBalance;
