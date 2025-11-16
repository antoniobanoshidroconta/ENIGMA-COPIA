import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FileText, Upload, Download, Eye, Trash2, ArrowLeft } from "lucide-react";

const OrderDocuments = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();

  // Documentos mock - en producción vendrán del backend
  const documents = [
    {
      id: 1,
      name: "Pedido_PV00001.pdf",
      type: "pdf",
      size: "245 KB",
      uploadDate: "2024-11-10",
      category: "Pedido"
    },
    {
      id: 2,
      name: "Especificaciones_Tecnicas.docx",
      type: "docx",
      size: "128 KB",
      uploadDate: "2024-11-12",
      category: "Especificaciones"
    },
    {
      id: 3,
      name: "Plano_Tecnico.dwg",
      type: "dwg",
      size: "1.2 MB",
      uploadDate: "2024-11-13",
      category: "Planos"
    }
  ];

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Documentos del Pedido</h1>
          <p className="text-gray-400">Pedido: {orderId}</p>
        </div>
        <div className="flex gap-3">
          <button
            className="flex items-center gap-2 bg-gradient-to-r from-[#003E51] to-[#64A70B] px-4 py-2 rounded-lg hover:opacity-90 transition-opacity"
          >
            <Upload size={18} />
            Subir Documento
          </button>
          <button
            onClick={() => navigate(`/order-tracking/${orderId}`)}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <ArrowLeft size={18} className="inline mr-2" />
            Volver al Pedido
          </button>
        </div>
      </div>

      {/* Info Box */}
      <div className="glass-effect p-4 rounded-xl border-l-4 border-blue-500">
        <p className="text-sm text-gray-300">
          ℹ️ <strong>Nota:</strong> Esta sección está preparada para integrar el sistema de gestión documental. 
          Próximamente se integrará con la ruta proporcionada para almacenar y recuperar documentos.
        </p>
      </div>

      {/* Documents List */}
      <div className="glass-effect p-6 rounded-2xl">
        <h2 className="text-2xl font-bold mb-6">Documentos Adjuntos</h2>
        
        {documents.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="mx-auto text-gray-600 mb-4" size={64} />
            <p className="text-gray-400">No hay documentos adjuntos a este pedido</p>
          </div>
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg hover:bg-gray-800 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-500/20 rounded-lg">
                    <FileText className="text-blue-400" size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold">{doc.name}</h3>
                    <p className="text-sm text-gray-400">
                      {doc.category} • {doc.size} • {doc.uploadDate}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="p-2 bg-blue-600/20 text-blue-400 rounded-lg hover:bg-blue-600/30 transition-colors">
                    <Eye size={18} />
                  </button>
                  <button className="p-2 bg-green-600/20 text-green-400 rounded-lg hover:bg-green-600/30 transition-colors">
                    <Download size={18} />
                  </button>
                  <button className="p-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upload Area */}
      <div className="glass-effect p-8 rounded-2xl border-2 border-dashed border-gray-700 hover:border-[#64A70B] transition-colors cursor-pointer">
        <div className="text-center">
          <Upload className="mx-auto text-gray-600 mb-4" size={48} />
          <p className="text-lg font-semibold mb-2">Arrastra archivos aquí</p>
          <p className="text-sm text-gray-400">o haz click para seleccionar</p>
          <p className="text-xs text-gray-500 mt-2">PDF, DOCX, DWG, imágenes (máx. 10MB)</p>
        </div>
      </div>
    </div>
  );
};

export default OrderDocuments;
