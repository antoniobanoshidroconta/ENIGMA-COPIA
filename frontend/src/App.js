import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Planner from "./pages/Planner";
import Analysis from "./pages/Analysis";
import Admin from "./pages/Admin";
import Search from "./pages/Search";
import OrdersList from "./pages/OrdersList";
import OrderTracking from "./pages/OrderTracking";
import AdvancedAnalytics from "./pages/AdvancedAnalytics";
import "@/App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="planner" element={<Planner />} />
          <Route path="analysis" element={<Analysis />} />
          <Route path="analytics" element={<AdvancedAnalytics />} />
          <Route path="admin" element={<Admin />} />
          <Route path="search" element={<Search />} />
          <Route path="orders" element={<OrdersList />} />
          <Route path="order-tracking/:orderId" element={<OrderTracking />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;