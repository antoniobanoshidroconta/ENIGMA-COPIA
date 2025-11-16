import React, { useState, useEffect } from "react";
import axios from "axios";
import { TrendingUp, Package, ShoppingCart, Factory, AlertCircle, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Dashboard = () => {
  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchKPIs();
  }, []);

  const fetchKPIs = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/dashboard/kpis`);
      setKpis(response.data.data);
    } catch (error) {
      console.error("Error fetching dashboard KPIs:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">Cargando dashboard...</div>
      </div>
    );
  }

  if (!kpis) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-red-400">Error al cargar datos del dashboard</div>
      </div>
    );
  }

  // Preparar datos para gráficos
  const moStatusData = Object.entries(kpis.manufacturing_orders.by_status || {}).map(([key, value]) => ({
    name: key.replace('_', ' '),
    value: value,
    fullName: {
      'IN_PROGRESS': 'En Progreso',
      'PLANNED': 'Planificada',
      'LAUNCHED': 'Lanzada',
      'COMPLETED': 'Completada',
      'PAUSED': 'Pausada'
    }[key] || key
  }));

  const stockStatusData = [
    { name: 'Crítico', value: kpis.stock_balance.critical, color: '#ef4444' },
    { name: 'Bajo', value: kpis.stock_balance.low, color: '#f59e0b' },
    { name: 'Normal', value: kpis.stock_balance.normal, color: '#10b981' }
  ];

  const purchaseStatusData = Object.entries(kpis.purchases.by_status || {}).map(([key, value]) => ({
    name: {
      'PENDING': 'Pendiente',
      'CONFIRMED': 'Confirmada',
      'PARTIAL': 'Parcial',
      'COMPLETED': 'Completada'
    }[key] || key,
    value: value
  }));

  const COLORS_MO = ['#8b5cf6', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b'];
  const COLORS_PURCHASE = ['#f59e0b', '#3b82f6', '#f97316', '#10b981'];

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2">Dashboard HIDROCONTA</h1>
        <p className="text-gray-400">Visión general del sistema ERP</p>
      </div>

      {/* Main KPI Cards - Órdenes de Fabricación */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-purple-900/30 to-gray-900 border border-purple-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <TrendingUp className="text-purple-400" size={24} />
            <span className="text-2xl font-bold text-white">{kpis.manufacturing_orders.in_progress}</span>
          </div>
          <p className="text-gray-400 text-sm">OF En Progreso</p>
        </div>

        <div className="bg-gradient-to-br from-green-900/30 to-gray-900 border border-green-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <CheckCircle className="text-green-400" size={24} />
            <span className="text-2xl font-bold text-white">{kpis.manufacturing_orders.suppliable}</span>
          </div>
          <p className="text-gray-400 text-sm">OF Suministrables</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-900/30 to-gray-900 border border-yellow-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <AlertTriangle className="text-yellow-400" size={24} />
            <span className="text-2xl font-bold text-white">{kpis.manufacturing_orders.pending_material}</span>
          </div>
          <p className="text-gray-400 text-sm">Pendiente Material</p>
        </div>

        <div className="bg-gradient-to-br from-red-900/30 to-gray-900 border border-red-700/50 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <XCircle className="text-red-400" size={24} />
            <span className="text-2xl font-bold text-white">{kpis.manufacturing_orders.non_fabricable}</span>
          </div>
          <p className="text-gray-400 text-sm">No Fabricables</p>
        </div>
      </div>

      {/* Secondary KPI Cards - Stock y Compras */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <Package className="text-blue-400" size={24} />
            <span className="text-2xl font-bold text-white">{kpis.stock_balance.total_articles}</span>
          </div>
          <p className="text-gray-400 text-sm mb-2">Artículos en Stock</p>
          <div className="text-xs text-gray-500">
            <span className="text-red-400 font-semibold">{kpis.stock_balance.critical}</span> críticos · 
            <span className="text-yellow-400 font-semibold ml-1">{kpis.stock_balance.low}</span> bajos
          </div>
        </div>

        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <ShoppingCart className="text-orange-400" size={24} />
            <span className="text-2xl font-bold text-white">{kpis.purchases.pending}</span>
          </div>
          <p className="text-gray-400 text-sm">Compras Pendientes</p>
        </div>

        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-5 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between mb-3">
            <Factory className="text-cyan-400" size={24} />
            <span className="text-2xl font-bold text-white">{kpis.manufacturing_orders.total}</span>
          </div>
          <p className="text-gray-400 text-sm">Total Órdenes Fabricación</p>
        </div>
      </div>

      {/* Alertas */}
      {kpis.alerts && kpis.alerts.length > 0 && (
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-5">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <AlertCircle className="text-yellow-400" size={24} />
            Alertas y Notificaciones
            <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full">{kpis.alerts.length}</span>
          </h2>
          <div className="space-y-2">
            {kpis.alerts.map((alert, index) => {
              const iconConfig = {
                critical: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-900/30', border: 'border-red-700' },
                warning: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-900/30', border: 'border-yellow-700' },
                info: { icon: AlertCircle, color: 'text-blue-400', bg: 'bg-blue-900/30', border: 'border-blue-700' }
              };
              const config = iconConfig[alert.type] || iconConfig.info;
              const Icon = config.icon;

              return (
                <div key={index} className={`${config.bg} border ${config.border} rounded-lg p-3 flex items-center gap-3`}>
                  <Icon className={config.color} size={20} />
                  <span className="flex-1 text-gray-300">{alert.message}</span>
                  <span className="text-xs text-gray-500 uppercase">{alert.category}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de Órdenes de Fabricación */}
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-6">
          <h2 className="text-xl font-bold mb-4">Estado de Órdenes de Fabricación</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={moStatusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ fullName, value }) => `${fullName}: ${value}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {moStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS_MO[index % COLORS_MO.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Gráfico de Stock */}
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-6">
          <h2 className="text-xl font-bold mb-4">Balance de Stock</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={stockStatusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {stockStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Gráfico de Compras */}
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-6 lg:col-span-2">
          <h2 className="text-xl font-bold mb-4">Estado de Pedidos de Compra</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={purchaseStatusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '0.5rem' }}
                labelStyle={{ color: '#f3f4f6' }}
              />
              <Legend wrapperStyle={{ color: '#9ca3af' }} />
              <Bar dataKey="value" name="Pedidos" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Resumen de Valores */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-6">
        <h2 className="text-xl font-bold mb-4">Resumen Financiero</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-700/50 rounded-lg p-4">
            <div className="text-sm text-gray-400 mb-1">Valor Total de Stock</div>
            <div className="text-2xl font-bold text-green-400">
              {new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(kpis.stock_balance.total_value)}
            </div>
          </div>
          <div className="bg-gray-700/50 rounded-lg p-4">
            <div className="text-sm text-gray-400 mb-1">Total en Pedidos de Compra</div>
            <div className="text-2xl font-bold text-blue-400">
              {new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(kpis.purchases.total_amount)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
