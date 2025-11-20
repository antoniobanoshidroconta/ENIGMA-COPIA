import React, { useState, useEffect, useRef } from "react";
import { 
  X, MessageSquare, FileText, Clock, Send, Upload, Download, 
  Trash2, User, Calendar, Package, TrendingUp, AlertCircle 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const OrderDetailModal = ({ order, isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState("info");
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [documents, setDocuments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr));
      } catch (e) {
        console.error("Error parsing user:", e);
      }
    }
  }, []);

  useEffect(() => {
    if (isOpen && order) {
      loadOrderData();
      
      // Polling para chat cada 5 segundos
      const interval = setInterval(() => {
        if (activeTab === "chat") {
          loadChatMessages();
        }
      }, 5000);
      
      return () => clearInterval(interval);
    }
  }, [isOpen, order, activeTab]);

  const loadOrderData = async () => {
    await Promise.all([
      loadChatMessages(),
      loadDocuments(),
      loadActivity()
    ]);
  };

  const loadChatMessages = async () => {
    if (!order) return;
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${BACKEND_URL}/api/chat/order/${order.order_id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.success) {
        setChatMessages(response.data.data || []);
      }
    } catch (error) {
      console.error("Error cargando chat:", error);
    }
  };

  const loadDocuments = async () => {
    if (!order) return;
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${BACKEND_URL}/api/orders/${order.order_id}/documents`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.success) {
        setDocuments(response.data.data || []);
      }
    } catch (error) {
      console.error("Error cargando documentos:", error);
    }
  };

  const loadActivity = async () => {
    if (!order) return;
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${BACKEND_URL}/api/orders/${order.order_id}/activity`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.success) {
        setActivities(response.data.data || []);
      }
    } catch (error) {
      console.error("Error cargando actividad:", error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || loading) return;

    const message = chatInput;
    setChatInput("");
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `${BACKEND_URL}/api/chat/order/${order.order_id}`,
        { message },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await loadChatMessages();
    } catch (error) {
      console.error("Error enviando mensaje:", error);
      toast.error("Error al enviar mensaje");
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("description", "");

    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `${BACKEND_URL}/api/orders/${order.order_id}/documents`,
        formData,
        { 
          headers: { 
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data"
          } 
        }
      );
      toast.success("Documento subido correctamente");
      await loadDocuments();
      await loadActivity();
    } catch (error) {
      console.error("Error subiendo documento:", error);
      toast.error("Error al subir documento");
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDeleteDocument = async (documentId) => {
    if (!confirm("¿Estás seguro de eliminar este documento?")) return;

    try {
      const token = localStorage.getItem("token");
      await axios.delete(
        `${BACKEND_URL}/api/orders/${order.order_id}/documents/${documentId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Documento eliminado");
      await loadDocuments();
      await loadActivity();
    } catch (error) {
      console.error("Error eliminando documento:", error);
      toast.error("Error al eliminar documento");
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      PENDING: "bg-yellow-500/20 text-yellow-400 border-yellow-500",
      IN_PROGRESS: "bg-blue-500/20 text-blue-400 border-blue-500",
      COMPLETED: "bg-green-500/20 text-green-400 border-green-500",
      BLOCKED: "bg-red-500/20 text-red-400 border-red-500"
    };
    return (
      <Badge className={`${styles[status] || styles.PENDING} border`}>
        {status}
      </Badge>
    );
  };

  const getActivityIcon = (action) => {
    switch(action) {
      case "document_uploaded":
        return <Upload size={16} className="text-blue-400" />;
      case "document_deleted":
        return <Trash2 size={16} className="text-red-400" />;
      case "chat_message":
        return <MessageSquare size={16} className="text-green-400" />;
      case "status_changed":
        return <TrendingUp size={16} className="text-purple-400" />;
      default:
        return <Clock size={16} className="text-gray-400" />;
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl border border-gray-700">
        {/* Header */}
        <div className="gradient-header p-6 rounded-t-2xl flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Detalle del Pedido</h2>
            <p className="text-gray-300 text-sm">{order.order_code}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-white hover:bg-white/20"
          >
            <X size={24} />
          </Button>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="bg-gray-800 border-b border-gray-700 px-6">
            <TabsTrigger value="info" className="data-[state=active]:bg-[#64A70B]">
              <Package size={16} className="mr-2" />
              Información
            </TabsTrigger>
            <TabsTrigger value="chat" className="data-[state=active]:bg-[#64A70B]">
              <MessageSquare size={16} className="mr-2" />
              Chat ({chatMessages.length})
            </TabsTrigger>
            <TabsTrigger value="documents" className="data-[state=active]:bg-[#64A70B]">
              <FileText size={16} className="mr-2" />
              Documentos ({documents.length})
            </TabsTrigger>
            <TabsTrigger value="activity" className="data-[state=active]:bg-[#64A70B]">
              <Clock size={16} className="mr-2" />
              Actividad ({activities.length})
            </TabsTrigger>
          </TabsList>

          {/* Información */}
          <TabsContent value="info" className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-gray-800 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-400 mb-3">Detalles del Pedido</h3>
                <div className="space-y-2">
                  <div>
                    <span className="text-xs text-gray-500">Código:</span>
                    <p className="font-mono text-cyan-400">{order.order_code}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Cliente:</span>
                    <p className="text-gray-200">{order.customer_name}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Artículo:</span>
                    <p className="font-mono text-sm text-gray-200">{order.article_id}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Estado:</span>
                    <div className="mt-1">{getStatusBadge(order.status)}</div>
                  </div>
                </div>
              </div>

              <div className="bg-gray-800 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-400 mb-3">Cantidades</h3>
                <div className="space-y-2">
                  <div>
                    <span className="text-xs text-gray-500">Total:</span>
                    <p className="text-xl font-bold text-white">{order.total_qty}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Entregado:</span>
                    <p className="text-lg font-semibold text-green-400">{order.delivered_qty}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Pendiente:</span>
                    <p className="text-lg font-semibold text-orange-400">{order.pending_qty}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-800 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-400 mb-3">Fechas</h3>
                <div className="space-y-2">
                  <div>
                    <span className="text-xs text-gray-500">Pedido:</span>
                    <p className="text-gray-200">{order.order_date || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Entrega:</span>
                    <p className="text-gray-200">{order.delivery_date || 'N/A'}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-800 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-400 mb-3">Prioridad</h3>
                <div className="space-y-2">
                  <div>
                    <span className="text-xs text-gray-500">Nivel:</span>
                    <p className="text-2xl font-bold text-yellow-400">{order.priority || 5}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Requiere Atención:</span>
                    <p className={`text-sm font-semibold ${order.requires_attention ? 'text-red-400' : 'text-green-400'}`}>
                      {order.requires_attention ? 'Sí' : 'No'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Chat */}
          <TabsContent value="chat" className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-850">
              {chatMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-500">
                  <MessageSquare size={48} className="mb-2 opacity-50" />
                  <p>No hay mensajes en este pedido</p>
                </div>
              ) : (
                chatMessages.map((msg, idx) => {
                  const isOwn = currentUser && msg.sender_id === currentUser.id;
                  return (
                    <div key={msg.id || idx} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                      <div className="max-w-[70%]">
                        {!isOwn && (
                          <p className="text-xs text-gray-400 mb-1 ml-2">{msg.sender_name}</p>
                        )}
                        <div className={`p-3 rounded-lg ${
                          isOwn 
                            ? "bg-gradient-to-r from-[#003E51] to-[#64A70B] text-white"
                            : "bg-gray-700 text-gray-100"
                        }`}>
                          <p className="text-sm">{msg.message}</p>
                          <p className="text-xs opacity-70 mt-1">
                            {new Date(msg.timestamp).toLocaleTimeString('es-ES', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-700 bg-gray-800">
              <div className="flex gap-2">
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Escribe un mensaje sobre este pedido..."
                  disabled={loading}
                  className="flex-1 bg-gray-700 border-gray-600 text-white"
                />
                <Button type="submit" disabled={loading} className="btn-gradient">
                  <Send size={18} />
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* Documentos */}
          <TabsContent value="documents" className="flex-1 overflow-y-auto p-6">
            <div className="mb-4">
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                className="btn-gradient"
              >
                <Upload size={18} className="mr-2" />
                Subir Documento
              </Button>
            </div>

            {documents.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <FileText size={48} className="mb-2 opacity-50" />
                <p>No hay documentos en este pedido</p>
              </div>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div key={doc.id} className="bg-gray-800 p-4 rounded-lg flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileText size={24} className="text-blue-400" />
                      <div>
                        <p className="font-semibold text-white">{doc.file_name}</p>
                        <p className="text-xs text-gray-400">
                          Subido por {doc.uploaded_by_name} • {new Date(doc.uploaded_at).toLocaleDateString('es-ES')}
                        </p>
                        <p className="text-xs text-gray-500">
                          {(doc.file_size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteDocument(doc.id)}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 size={18} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Actividad */}
          <TabsContent value="activity" className="flex-1 overflow-y-auto p-6">
            {activities.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <Clock size={48} className="mb-2 opacity-50" />
                <p>No hay actividad registrada</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activities.map((activity) => (
                  <div key={activity.id} className="bg-gray-800 p-4 rounded-lg flex gap-3">
                    <div className="mt-1">{getActivityIcon(activity.action)}</div>
                    <div className="flex-1">
                      <p className="text-sm text-white">{activity.description}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {activity.user_name} • {new Date(activity.timestamp).toLocaleString('es-ES')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default OrderDetailModal;
