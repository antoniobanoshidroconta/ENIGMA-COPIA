import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { LogIn, AlertCircle, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await axios.post(`${BACKEND_URL}/api/auth/login`, credentials);
      
      if (response.data.success) {
        const { access_token, user } = response.data.data;
        
        // Guardar token y usuario
        localStorage.setItem("token", access_token);
        localStorage.setItem("user", JSON.stringify(user));
        
        // Configurar header de autorización para futuras peticiones
        axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
        
        // Actualizar contexto de autenticación
        login(user);
        
        navigate("/dashboard");
      }
    } catch (err) {
      console.error("Login error:", err);
      setError(err.response?.data?.detail || "Error al iniciar sesión");
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = (role) => {
    const demoUsers = {
      admin: { username: "admin", password: "admin123" },
      manager: { username: "carlos.garcia", password: "carlos123" },
      operator: { username: "operador", password: "operador123" }
    };
    setCredentials(demoUsers[role]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo y Branding */}
        <div className="text-center mb-8">
          {/* Imagen de portada */}
          <div className="mx-auto mb-6 rounded-2xl overflow-hidden border-2 border-gray-700 shadow-2xl">
            <img 
              src="https://customer-assets.emergentagent.com/job_production-hub-39/artifacts/2w1epn02_unnamed%20%288%29.jpg" 
              alt="HIDROCONTA ENIGMA" 
              className="w-full h-auto object-cover"
              style={{ maxHeight: '280px' }}
            />
          </div>
          
          <div className="mx-auto" style={{ width: '280px' }}>
            <h1 className="text-4xl font-bold text-white mb-2 tracking-wider" style={{ fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '0.05em' }}>
              ENIGMA
            </h1>
            <p className="text-sm text-gray-400" style={{ letterSpacing: '0.1em' }}>
              A HIDROCONTA INNOVATION
            </p>
          </div>
        </div>

        {/* Login Form */}
        <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl border border-gray-700 p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex items-center gap-2" data-testid="login-error">
                <AlertCircle className="text-red-500 flex-shrink-0" size={20} />
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Usuario
              </label>
              <input
                type="text"
                value={credentials.username}
                onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#64A70B] focus:border-transparent"
                placeholder="Ingrese su usuario"
                required
                data-testid="username-input"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Contraseña
              </label>
              <input
                type="password"
                value={credentials.password}
                onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#64A70B] focus:border-transparent"
                placeholder="Ingrese su contraseña"
                required
                data-testid="password-input"
              />
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-[#003E51] to-[#64A70B] text-white py-3 rounded-lg font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              data-testid="login-btn"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Iniciando sesión...
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  Iniciar Sesión
                </>
              )}
            </button>
          </form>

          {/* Demo Credentials */}
          <div className="mt-6 pt-6 border-t border-gray-700">
            <p className="text-xs text-gray-400 mb-3 text-center">Credenciales de prueba:</p>
            <div className="flex flex-wrap gap-2 justify-center">
              <button
                onClick={() => fillDemoCredentials('admin')}
                className="text-xs px-3 py-1 bg-purple-500/20 text-purple-400 rounded hover:bg-purple-500/30 transition-colors"
                data-testid="demo-admin"
              >
                Admin
              </button>
              <button
                onClick={() => fillDemoCredentials('manager')}
                className="text-xs px-3 py-1 bg-blue-500/20 text-blue-400 rounded hover:bg-blue-500/30 transition-colors"
                data-testid="demo-manager"
              >
                Manager
              </button>
              <button
                onClick={() => fillDemoCredentials('operator')}
                className="text-xs px-3 py-1 bg-green-500/20 text-green-400 rounded hover:bg-green-500/30 transition-colors"
                data-testid="demo-operator"
              >
                Operador
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-xs text-gray-500">
            © 2025 HIDROCONTA - ENIGMA
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;