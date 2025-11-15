import React, { useState } from "react";
import { Database, CheckCircle, XCircle, AlertCircle, Activity } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const Admin = () => {
  const [validationResults, setValidationResults] = useState(null);
  const [isValidating, setIsValidating] = useState(false);

  const handleValidation = () => {
    setIsValidating(true);
    setTimeout(() => {
      // Simulación de validación
      setValidationResults({
        database: { status: "ok", message: "Conexión a base de datos correcta" },
        articles: { status: "ok", message: "50 artículos validados" },
        stock: { status: "warning", message: "Algunas inconsistencias en niveles de stock" },
        orders: { status: "ok", message: "Todos los pedidos validados" },
        manufacturing: { status: "ok", message: "20 órdenes de fabricación activas" },
      });
      setIsValidating(false);
    }, 2000);
  };

  const getStatusIcon = (status) => {
    if (status === "ok") return <CheckCircle className="text-green-400" size={24} />;
    if (status === "warning") return <AlertCircle className="text-yellow-400" size={24} />;
    return <XCircle className="text-red-400" size={24} />;
  };

  const systemMetrics = [
    { label: "Estado del Sistema", value: "Operacional", status: "ok" },
    { label: "Uptime", value: "99.9%", status: "ok" },
    { label: "Tiempo de Respuesta", value: "<100ms", status: "ok" },
    { label: "Uso de Memoria", value: "45%", status: "ok" },
  ];

  return (
    <div className="space-y-8 fade-in" data-testid="admin-page">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2" data-testid="admin-title">Administración</h1>
        <p className="text-gray-400">Panel de control y validación del sistema</p>
      </div>

      {/* System Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {systemMetrics.map((metric, index) => (
          <Card key={index} className="bg-gray-900 border-gray-800" data-testid={`metric-${index}`}>
            <CardHeader className="pb-3">
              <CardDescription className="text-gray-400">{metric.label}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold">{metric.value}</p>
                {getStatusIcon(metric.status)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Validation Section */}
      <div className="glass-effect p-6 rounded-2xl" data-testid="validation-section">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Database size={24} className="text-[#64A70B]" />
            <div>
              <h2 className="text-xl font-semibold">Validador de Integridad</h2>
              <p className="text-sm text-gray-400">Verificar la consistencia de datos del sistema</p>
            </div>
          </div>
          <button
            onClick={handleValidation}
            disabled={isValidating}
            className="bg-gradient-to-r from-[#003E51] to-[#64A70B] px-6 py-3 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
            data-testid="validate-btn"
          >
            {isValidating ? (
              <>
                <Activity className="animate-spin" size={20} />
                Validando...
              </>
            ) : (
              <>
                <CheckCircle size={20} />
                Ejecutar Validación
              </>
            )}
          </button>
        </div>

        {validationResults && (
          <div className="space-y-3 mt-6" data-testid="validation-results">
            {Object.entries(validationResults).map(([key, result]) => (
              <div
                key={key}
                className="flex items-center justify-between bg-gray-800/50 p-4 rounded-xl"
                data-testid={`result-${key}`}
              >
                <div className="flex items-center gap-3">
                  {getStatusIcon(result.status)}
                  <div>
                    <p className="font-semibold capitalize">{key.replace("_", " ")}</p>
                    <p className="text-sm text-gray-400">{result.message}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* System Architecture Visualization */}
      <div className="glass-effect p-6 rounded-2xl" data-testid="architecture-section">
        <h2 className="text-xl font-semibold mb-6">Arquitectura del Sistema</h2>
        <div className="bg-gray-800/50 p-8 rounded-xl">
          <div className="flex flex-col items-center gap-6">
            {/* Frontend Layer */}
            <div className="w-full max-w-2xl bg-gradient-to-r from-[#003E51] to-[#64A70B] p-6 rounded-xl text-center">
              <h3 className="text-lg font-bold mb-2">Frontend - React</h3>
              <p className="text-sm text-gray-200">Dashboard | Planner | Analysis | Admin | Search</p>
            </div>

            {/* Arrow */}
            <div className="text-3xl text-gray-600">↓</div>

            {/* Backend Layer */}
            <div className="w-full max-w-2xl bg-gradient-to-r from-blue-600 to-purple-600 p-6 rounded-xl text-center">
              <h3 className="text-lg font-bold mb-2">Backend - FastAPI</h3>
              <p className="text-sm text-gray-200">KPIs | Production | Gantt | Analysis | Search | Chatbot</p>
            </div>

            {/* Arrow */}
            <div className="text-3xl text-gray-600">↓</div>

            {/* Data Layer */}
            <div className="grid grid-cols-2 gap-4 w-full max-w-2xl">
              <div className="bg-gray-700 p-4 rounded-xl text-center">
                <h3 className="font-bold mb-1">MongoDB</h3>
                <p className="text-xs text-gray-400">Base de datos</p>
              </div>
              <div className="bg-gray-700 p-4 rounded-xl text-center">
                <h3 className="font-bold mb-1">Gemini AI</h3>
                <p className="text-xs text-gray-400">Chatbot inteligente</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Configuration */}
      <div className="glass-effect p-6 rounded-2xl" data-testid="config-section">
        <h2 className="text-xl font-semibold mb-4">Configuración del Sistema</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-800/50 p-4 rounded-xl">
            <p className="text-sm text-gray-400 mb-1">Versión</p>
            <p className="font-semibold">ENIGMA v4.0</p>
          </div>
          <div className="bg-gray-800/50 p-4 rounded-xl">
            <p className="text-sm text-gray-400 mb-1">Entorno</p>
            <p className="font-semibold">Producción</p>
          </div>
          <div className="bg-gray-800/50 p-4 rounded-xl">
            <p className="text-sm text-gray-400 mb-1">Backend API</p>
            <p className="font-semibold">FastAPI 0.110.1</p>
          </div>
          <div className="bg-gray-800/50 p-4 rounded-xl">
            <p className="text-sm text-gray-400 mb-1">Frontend</p>
            <p className="font-semibold">React 19.2.0</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Admin;