import React, { useState, useEffect, useRef } from "react";
import { Bot, X, Send, Minimize2, Maximize, Move } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const SalesChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "¡Hola! Soy el asistente de pedidos de venta de ENIGMA. ¿En qué puedo ayudarte?"
    }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const chatboxRef = useRef(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const dragActiveRef = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || loading) return;

    const userMessage = inputMessage;
    setInputMessage("");
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${BACKEND_URL}/api/sales-chatbot`,
        { message: userMessage },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setMessages(prev => [
          ...prev,
          { role: "assistant", content: response.data.response }
        ]);
      }
    } catch (error) {
      console.error("Error chatbot:", error);
      toast.error("Error al comunicarse con el asistente");
      setMessages(prev => [
        ...prev,
        { role: "assistant", content: "Disculpa, encontré un error. Por favor intenta de nuevo." }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickQuestions = [
    "¿Cuántos pedidos tengo pendientes?",
    "Estado de mis pedidos recientes",
    "¿Qué pedidos están bloqueados?",
    "Resumen de entregas de hoy"
  ];

  const handleQuickQuestion = (question) => {
    setInputMessage(question);
  };

  // Drag functionality
  const startDrag = (e) => {
    // Solo drag desde el header, no desde botones
    if (e.target.tagName === 'BUTTON' || e.target.closest('button') || 
        e.target.tagName === 'svg' || e.target.tagName === 'path') {
      return;
    }

    dragActiveRef.current = true;
    setIsDragging(true);

    const rect = chatboxRef.current.getBoundingClientRect();
    dragOffsetRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const onMouseMove = (e) => {
    if (!dragActiveRef.current) return;

    const newX = e.clientX - dragOffsetRef.current.x;
    const newY = e.clientY - dragOffsetRef.current.y;

    // Límites
    const maxX = window.innerWidth - (chatboxRef.current?.offsetWidth || 0);
    const maxY = window.innerHeight - (chatboxRef.current?.offsetHeight || 0);

    setPosition({
      x: Math.max(0, Math.min(newX, maxX)),
      y: Math.max(0, Math.min(newY, maxY))
    });
  };

  const onMouseUp = () => {
    dragActiveRef.current = false;
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
      return () => {
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
      };
    }
  }, [isDragging]);

  useEffect(() => {
    if (!isOpen) {
      setPosition({ x: 0, y: 0 });
      setIsFullscreen(false);
      setIsMinimized(false);
    }
  }, [isOpen]);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-gradient-to-r from-[#003E51] to-[#64A70B] hover:opacity-90 text-white p-4 rounded-full shadow-2xl transition-all z-50 flex items-center gap-2"
        title="Abrir Asistente de Pedidos"
      >
        <Bot size={24} />
        <span className="font-semibold">Asistente Pedidos</span>
      </button>
    );
  }

  return (
    <div
      ref={chatboxRef}
      className="fixed z-50 shadow-2xl"
      style={{
        top: isFullscreen ? 0 : `${position.y || window.innerHeight - 600}px`,
        left: isFullscreen ? 0 : `${position.x || window.innerWidth - 420}px`,
        width: isFullscreen ? "100vw" : isMinimized ? "320px" : "400px",
        maxHeight: isFullscreen ? "100vh" : "600px",
        cursor: isDragging ? "grabbing" : "default",
        touchAction: "none"
      }}
    >
      <Card className="h-full flex flex-col bg-gray-900 border-gray-700">
        {/* Header */}
        <div
          className="gradient-header flex items-center justify-between p-4 rounded-t-lg cursor-grab active:cursor-grabbing"
          onPointerDown={startDrag}
          onMouseDown={startDrag}
          style={{ touchAction: "none" }}
        >
          <div className="flex items-center gap-2">
            <Bot className="text-white" size={20} />
            <h3 className="text-white font-bold">Asistente Pedidos</h3>
          </div>
          <div className="flex items-center space-x-2">
            <p className="text-xs text-gray-300">
              {isFullscreen ? "Pantalla completa" : isDragging ? "Moviendo..." : "Arrastra para mover"}
            </p>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? "Restaurar" : "Pantalla completa"}
            >
              <Maximize size={18} />
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setIsMinimized(!isMinimized)}
              title="Minimizar"
            >
              <Minimize2 size={18} />
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setIsOpen(false)}
              title="Cerrar"
            >
              <X size={18} />
            </Button>
          </div>
        </div>

        {/* Body */}
        {!isMinimized && (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-800">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] p-3 rounded-lg ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-[#003E51] to-[#64A70B] text-white"
                        : "bg-gray-700 text-gray-100"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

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

            {/* Quick Questions */}
            {messages.length <= 1 && (
              <div className="p-3 bg-gray-750 border-t border-gray-700">
                <p className="text-xs text-gray-400 mb-2">Preguntas rápidas:</p>
                <div className="grid grid-cols-2 gap-2">
                  {quickQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleQuickQuestion(q)}
                      className="text-xs p-2 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded transition-colors text-left"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-700 bg-gray-800">
              <div className="flex gap-2">
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Escribe tu pregunta..."
                  disabled={loading}
                  className="flex-1 bg-gray-700 border-gray-600 text-white"
                />
                <Button type="submit" disabled={loading} className="btn-gradient">
                  <Send size={18} />
                </Button>
              </div>
            </form>
          </>
        )}
      </Card>
    </div>
  );
};

export default SalesChatbot;
