import React, { useState, useEffect, useRef } from "react";
import { MessageSquare, X, Send, Users, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const SalesOrdersChatDrawer = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Obtener usuario actual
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
    if (isOpen) {
      loadMessages();
      loadUsers();
      
      // Polling cada 5 segundos
      const interval = setInterval(() => {
        loadMessages();
      }, 5000);
      
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadMessages = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${BACKEND_URL}/api/chat/general`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setMessages(response.data.data || []);
      }
    } catch (error) {
      console.error("Error cargando mensajes:", error);
    }
  };

  const loadUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${BACKEND_URL}/api/users`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setUsers(response.data.data || []);
      }
    } catch (error) {
      console.error("Error cargando usuarios:", error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || loading) return;

    const messageText = inputMessage;
    setInputMessage("");
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${BACKEND_URL}/api/chat/general`,
        { message: messageText },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        await loadMessages(); // Recargar mensajes
      }
    } catch (error) {
      console.error("Error enviando mensaje:", error);
      toast.error("Error al enviar mensaje");
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async () => {
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `${BACKEND_URL}/api/chat/mark-read`,
        { chat_type: "general" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (error) {
      console.error("Error marcando como leído:", error);
    }
  };

  useEffect(() => {
    if (isOpen && messages.length > 0) {
      markAsRead();
    }
  }, [isOpen, messages.length]);

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full md:w-[500px] bg-gray-900 shadow-2xl z-50 flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="gradient-header p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MessageSquare className="text-white" size={24} />
            <div>
              <h2 className="text-white font-bold text-lg">Chat General - Pedidos</h2>
              <p className="text-gray-300 text-xs">
                {users.length} usuario{users.length !== 1 ? 's' : ''} conectado{users.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-white hover:bg-white/20"
          >
            <X size={20} />
          </Button>
        </div>

        {/* Users List */}
        <div className="bg-gray-800 p-3 border-b border-gray-700">
          <div className="flex items-center gap-2 mb-2">
            <Users size={16} className="text-gray-400" />
            <span className="text-sm text-gray-400 font-semibold">Usuarios Activos:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {currentUser && (
              <Badge variant="outline" className="bg-[#64A70B]/20 text-[#64A70B] border-[#64A70B]">
                {currentUser.name || currentUser.email} (Tú)
              </Badge>
            )}
            {users.map((user) => (
              <Badge key={user.id} variant="outline" className="bg-gray-700 text-gray-300 border-gray-600">
                {user.name || user.email}
                {user.department && <span className="text-xs ml-1">({user.department})</span>}
              </Badge>
            ))}
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-850">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <MessageSquare size={48} className="mb-2 opacity-50" />
              <p className="text-sm">No hay mensajes aún</p>
              <p className="text-xs text-gray-600">Sé el primero en iniciar la conversación</p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isOwnMessage = currentUser && msg.sender_id === currentUser.id;
              const isAI = msg.sender_name === "IA" || msg.sender_name === "Asistente IA";
              
              return (
                <div
                  key={msg.id || idx}
                  className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                >
                  <div className="max-w-[80%]">
                    {/* Sender name */}
                    {!isOwnMessage && (
                      <div className="flex items-center gap-1 mb-1 ml-2">
                        {isAI && <Bot size={12} className="text-purple-400" />}
                        <p className={`text-xs ${isAI ? 'text-purple-400' : 'text-gray-400'} font-semibold`}>
                          {msg.sender_name}
                        </p>
                      </div>
                    )}
                    
                    {/* Message bubble */}
                    <div
                      className={`p-3 rounded-lg ${
                        isOwnMessage
                          ? "bg-gradient-to-r from-[#003E51] to-[#64A70B] text-white"
                          : isAI
                          ? "bg-purple-900/30 border border-purple-700/50 text-purple-100"
                          : "bg-gray-700 text-gray-100"
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap break-words">{msg.message}</p>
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

          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-700 text-gray-100 p-3 rounded-lg">
                <div className="flex space-x-2">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-gray-800 border-t border-gray-700">
          <form onSubmit={handleSendMessage}>
            <div className="flex gap-2">
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Escribe un mensaje sobre pedidos..."
                disabled={loading}
                className="flex-1 bg-gray-700 border-gray-600 text-white placeholder-gray-400"
              />
              <Button 
                type="submit" 
                disabled={loading || !inputMessage.trim()}
                className="btn-gradient"
              >
                <Send size={18} />
              </Button>
            </div>
          </form>
          
          <p className="text-xs text-gray-500 mt-2 text-center">
            Chat para discusión general sobre pedidos de venta
          </p>
        </div>
      </div>
    </>
  );
};

export default SalesOrdersChatDrawer;
