import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Planner from "./pages/Planner";
import Admin from "./pages/Admin";
import Search from "./pages/Search";
import OrdersList from "./pages/OrdersList";
import OrderTracking from "./pages/OrderTracking";
import OrderDocuments from "./pages/OrderDocuments";
import MaterialAllocator from "./pages/MaterialAllocator";
import ProductionScheduler from "./pages/ProductionScheduler";
import StockBalance from "./pages/StockBalance";
import OrdenesFabricacion from "./pages/OrdenesFabricacion";
import Compras from "./pages/Compras";
import Estructuras from "./pages/Estructuras";
import Calculadora from "./pages/Calculadora";
import AdminSchemaViewer from "./pages/AdminSchemaViewer";
import Analysis from "./pages/Analysis";
import AdvancedAnalytics from "./pages/AdvancedAnalytics";
import "@/App.css";

// Componente de ruta protegida
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-white text-xl animate-pulse">Cargando...</div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route 
        path="/login" 
        element={
          isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
        } 
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="planner" element={<Planner />} />
        <Route path="material-allocator" element={<MaterialAllocator />} />
        <Route path="production-scheduler" element={<ProductionScheduler />} />
        <Route path="stock-balance" element={<StockBalance />} />
        <Route path="ordenes-fabricacion" element={<OrdenesFabricacion />} />
        <Route path="compras" element={<Compras />} />
        <Route path="estructuras" element={<Estructuras />} />
        <Route path="calculadora" element={<Calculadora />} />
        <Route path="analysis" element={<Analysis />} />
        <Route path="advanced-analytics" element={<AdvancedAnalytics />} />
        <Route path="admin" element={<Admin />} />
        <Route path="admin/schema" element={<AdminSchemaViewer />} />
        <Route path="search" element={<Search />} />
        <Route path="pedidos-venta" element={<OrdersList />} />
        <Route path="orders" element={<OrdersList />} />
        <Route path="order-tracking/:orderId" element={<OrderTracking />} />
        <Route path="order-documents/:orderId" element={<OrderDocuments />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;