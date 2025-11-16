import React, { useState, useEffect } from "react";
import axios from "axios";
import { TrendingUp, Package, ShoppingCart, Factory, AlertCircle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Dashboard = () => {
  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchKPIs();
  }, []);

  const fetchKPIs = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/kpis`);
      setKpis(response.data.data);
    } catch (error) {
      console.error("Error fetching KPIs:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse" data-testid="dashboard-loading">Cargando datos...</div>
      </div>
    );
  }

  if (!kpis) return <div data-testid="dashboard-error">Error al cargar datos</div>;

  const statsCards = [
    {
      title: "Artículos Totales",
      value: kpis.overview.total_articles,
      icon: Package,
      color: "from-blue-500 to-blue-600",
      testId: "total-articles"
    },
    {
      title: "Valor de Inventario",
      value: `$${kpis.overview.total_stock_value.toLocaleString()}`,
      icon: TrendingUp,
      color: "from-green-500 to-green-600",
      testId: "stock-value"
    },
    {
      title: "Pedidos Pendientes",
      value: kpis.overview.pending_sales_orders,
      icon: ShoppingCart,
      color: "from-yellow-500 to-yellow-600",
      testId: "pending-orders"
    },
    {
      title: "Producción Activa",
      value: kpis.overview.manufacturing_in_progress,
      icon: Factory,
      color: "from-purple-500 to-purple-600",
      testId: "active-production"
    },
  ];

  const performanceData = [
    { name: "Rotación", value: kpis.performance.inventory_turnover },
    { name: "Fill Rate", value: kpis.performance.fill_rate },
    { name: "On-Time", value: kpis.performance.on_time_delivery },
  ];

  const COLORS = ['#003E51', '#64A70B', '#F0AD4E'];

  return (
    <div className="space-y-8 fade-in" data-testid="dashboard-page">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2" data-testid="dashboard-title">
          Dashboard
        </h1>
        <p className="text-gray-400">Visión general del sistema ENIGMA</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((stat, index) => (
          <div
            key={index}
            className="glass-effect p-6 rounded-2xl card-hover"
            data-testid={stat.testId}
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                <stat.icon className="text-white" size={24} />
              </div>
            </div>
            <h3 className="text-3xl font-bold mb-1">{stat.value}</h3>
            <p className="text-gray-400 text-sm">{stat.title}</p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Metrics */}
        <div className="glass-effect p-6 rounded-2xl" data-testid="performance-chart">
          <h2 className="text-xl font-semibold mb-6">Métricas de Rendimiento</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={performanceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a2234',
                  border: '1px solid #2d3748',
                  borderRadius: '8px'
                }}
              />
              <Bar dataKey="value" fill="url(#colorGradient)" radius={[8, 8, 0, 0]} />
              <defs>
                <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#003E51" />
                  <stop offset="100%" stopColor="#64A70B" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Distribution Pie */}
        <div className="glass-effect p-6 rounded-2xl" data-testid="distribution-chart">
          <h2 className="text-xl font-semibold mb-6">Distribución de Operaciones</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={performanceData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {performanceData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Alerts Section */}
      <div className="glass-effect p-6 rounded-2xl" data-testid="alerts-section">
        <div className="flex items-center gap-3 mb-4">
          <AlertCircle className="text-yellow-500" size={24} />
          <h2 className="text-xl font-semibold">Alertas y Notificaciones</h2>
        </div>
        <div className="space-y-3">
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
            <p className="text-sm text-yellow-400">
              <strong>Stock Bajo:</strong> 5 artículos por debajo del punto de reorden
            </p>
          </div>
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
            <p className="text-sm text-green-400">
              <strong>Rendimiento:</strong> Eficiencia de producción al {kpis.performance.fill_rate}%
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;