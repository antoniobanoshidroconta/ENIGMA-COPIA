import React, { useState, useEffect } from "react";
import axios from "axios";
import { GitBranch, Package, CheckCircle, XCircle } from "lucide-react";
import SortableTable from "../components/SortableTable";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Estructuras = () => {
  const [structures, setStructures] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [loading, setLoading] = useState(true);
  const [expandedStructure, setExpandedStructure] = useState(null);

  useEffect(() => {
    fetchStructures();
  }, []);

  const fetchStructures = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BACKEND_URL}/api/structures`);
      setStructures(response.data.data.structures);
      setMetrics(response.data.data.metrics);
    } catch (error) {
      console.error("Error fetching structures:", error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      key: "structure_id",
      label: "ID Estructura",
      sortable: true,
      filterable: true,
      render: (value) => <span className="font-mono font-semibold">{value}</span>
    },
    {
      key: "article_code",
      label: "Artículo",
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
      key: "version",
      label: "Versión",
      sortable: true,
      filterable: false,
      render: (value) => <span className="font-mono">{value}</span>
    },
    {
      key: "is_active",
      label: "Estado",
      sortable: true,
      filterable: false,
      render: (value) => value ? (
        <span className="flex items-center gap-1 text-green-400">
          <CheckCircle size={16} /> Activa
        </span>
      ) : (
        <span className="flex items-center gap-1 text-gray-500">
          <XCircle size={16} /> Inactiva
        </span>
      )
    },
    {
      key: "valid_from",
      label: "Válida Desde",
      sortable: true,
      filterable: false,
    }
  ];

  const handleRowClick = (structure) => {
    setExpandedStructure(expandedStructure?.structure_id === structure.structure_id ? null : structure);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-400 animate-pulse">Cargando estructuras...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2">Estructuras de Productos (BOM)</h1>
        <p className="text-gray-400">Gestión de componentes y versiones</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <GitBranch className="text-[#64A70B]" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.total || 0}</p>
              <p className="text-sm text-gray-400">Total Estructuras</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <CheckCircle className="text-green-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.active || 0}</p>
              <p className="text-sm text-gray-400">Activas</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <XCircle className="text-gray-500" size={24} />
            <div>
              <p className="text-2xl font-bold">{metrics.inactive || 0}</p>
              <p className="text-sm text-gray-400">Inactivas</p>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-effect p-6 rounded-2xl">
        <h2 className="text-2xl font-bold mb-6">Lista de Estructuras</h2>
        <SortableTable
          data={structures}
          columns={columns}
          onRowClick={handleRowClick}
          rowTestId="structure-row"
        />
      </div>

      {/* Expanded Detail */}
      {expandedStructure && (
        <div className="glass-effect p-6 rounded-2xl border-l-4 border-[#64A70B]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-2xl font-bold">Detalle: {expandedStructure.structure_id}</h3>
            <button
              onClick={() => setExpandedStructure(null)}
              className="text-gray-400 hover:text-white"
            >
              ✕
            </button>
          </div>

          {/* Tasks and Materials */}
          <div className="space-y-3">
            <h4 className="font-semibold text-lg mb-3">Tareas y Materiales:</h4>
            {expandedStructure.tasks?.map((task) => (
              <div key={task.task_id} className="bg-gray-800/50 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold">{task.task_name}</span>
                  <span className="text-sm text-gray-400">Secuencia: {task.sequence}</span>
                </div>

                {/* Materials if task is Montaje */}
                {task.task_name === "Montaje" && task.materials && (
                  <div className="mt-3">
                    <p className="text-sm font-semibold mb-2">Materiales necesarios:</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {task.materials.map((mat, idx) => (
                        <div key={idx} className="text-sm bg-gray-900 p-3 rounded">
                          <div className="flex justify-between mb-1">
                            <span className="font-mono">{mat.material_id}</span>
                            <span className="text-[#64A70B] font-semibold">
                              {mat.quantity} {mat.unit}
                            </span>
                          </div>
                          <p className="text-gray-400 text-xs">{mat.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Estructuras;
