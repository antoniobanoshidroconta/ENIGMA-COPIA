import React, { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Calendar, BarChart3, Settings, MessageSquare, Menu, X, ClipboardList, TrendingUp, LogOut, User, ShoppingCart, GitBranch, Calculator, Wrench } from "lucide-react";
import ChatBot from "./ChatBot";
import NotificationCenter from "./NotificationCenter";
import { useAuth } from "../context/AuthContext";

const Layout = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { path: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/pedidos-venta", icon: ClipboardList, label: "Pedidos de Venta" },
    { path: "/planner", icon: Calendar, label: "Planificador" },
    { path: "/stock-balance", icon: TrendingUp, label: "Balance Stock" },
    { path: "/ordenes-fabricacion", icon: Wrench, label: "OF" },
    { path: "/compras", icon: ShoppingCart, label: "Compras" },
    { path: "/estructuras", icon: GitBranch, label: "Estructuras" },
    { path: "/calculadora", icon: Calculator, label: "Calculadora" },
    { path: "/analysis", icon: BarChart3, label: "Analitycs" },
    { path: "/advanced-analytics", icon: TrendingUp, label: "Analitycs+" },
    { path: "/admin", icon: Settings, label: "Admin" },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-full bg-gray-900 border-r border-gray-800 z-40 transition-all duration-300 ${
          sidebarOpen ? "w-64" : "w-20"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-24 flex items-center justify-between px-6 border-b border-gray-800">
            {sidebarOpen && (
              <div>
                <h1 className="text-2xl font-bold tracking-wider" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  ENIGMA
                </h1>
                <p className="text-xs text-gray-400" style={{ letterSpacing: '0.05em' }}>HIDROCONTA</p>
              </div>
            )}
            <div className="flex items-center gap-2">
              <NotificationCenter />
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                data-testid="sidebar-toggle-btn"
              >
                {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? "bg-gradient-to-r from-[#003E51] to-[#64A70B] text-white"
                      : "hover:bg-gray-800 text-gray-300"
                  }`
                }
                data-testid={`nav-${item.label.toLowerCase()}`}
              >
                <item.icon size={20} />
                {sidebarOpen && <span className="font-medium">{item.label}</span>}
              </NavLink>
            ))}
          </nav>

          {/* Chat Button */}
          <div className="p-4 border-t border-gray-800">
            <button
              onClick={() => setChatOpen(!chatOpen)}
              className="w-full flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-[#003E51] to-[#64A70B] rounded-lg hover:opacity-90 transition-opacity mb-3"
              data-testid="chat-toggle-btn"
            >
              <MessageSquare size={20} />
              {sidebarOpen && <span className="font-medium">IA Chat</span>}
            </button>

            {/* User Panel */}
            {user && (
              <div className="bg-gray-800/50 rounded-lg p-3">
                {sidebarOpen ? (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <User size={16} className="text-gray-400" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{user.full_name}</p>
                        <p className="text-xs text-gray-400">{user.role}</p>
                      </div>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 bg-red-500/10 text-red-400 rounded hover:bg-red-500/20 transition-colors text-sm"
                      data-testid="logout-btn"
                    >
                      <LogOut size={14} />
                      Cerrar Sesión
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleLogout}
                    className="w-full p-2 hover:bg-gray-700 rounded transition-colors"
                    title="Cerrar Sesión"
                  >
                    <LogOut size={18} className="text-red-400" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={`transition-all duration-300 ${
          sidebarOpen ? "ml-64" : "ml-20"
        }`}
      >
        <main className="min-h-screen p-8">
          <Outlet />
        </main>
      </div>

      {/* ChatBot Modal */}
      {chatOpen && <ChatBot onClose={() => setChatOpen(false)} />}
    </div>
  );
};

export default Layout;