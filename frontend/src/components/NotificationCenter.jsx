import React, { useState, useEffect } from "react";
import axios from "axios";
import { Bell, X, Check, CheckCheck, AlertCircle, Info, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const NotificationCenter = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchNotifications();
    // Simular polling cada 30 segundos
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/notifications?limit=20`);
      setNotifications(response.data.data.notifications);
      setUnreadCount(response.data.data.unread_count);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await axios.put(`${BACKEND_URL}/api/notifications/${notificationId}/mark-read`);
      fetchNotifications();
    } catch (error) {
      console.error("Error marking notification:", error);
    }
  };

  const markAllAsRead = async () => {
    setLoading(true);
    try {
      await axios.post(`${BACKEND_URL}/api/notifications/mark-all-read`);
      await fetchNotifications();
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case "STOCK_LOW":
      case "ORDER_BLOCKED":
      case "DELIVERY_DELAYED":
        return <AlertCircle className="text-red-500" size={20} />;
      case "PRODUCTION_ISSUE":
        return <AlertTriangle className="text-yellow-500" size={20} />;
      case "SUCCESS":
      case "ORDER_COMPLETED":
        return <Check className="text-green-500" size={20} />;
      default:
        return <Info className="text-blue-500" size={20} />;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "critical":
        return "border-red-500";
      case "high":
        return "border-orange-500";
      case "normal":
        return "border-blue-500";
      default:
        return "border-gray-700";
    }
  };

  return (
    <div className="relative" data-testid="notification-center">
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg hover:bg-gray-800 transition-colors"
        data-testid="notification-bell"
      >
        <Bell size={22} className="text-gray-300" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {isOpen && (
        <div className="absolute left-full ml-2 top-0 w-80 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl z-50" data-testid="notification-panel">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-800">
            <h3 className="font-semibold text-lg">Notificaciones</h3>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  disabled={loading}
                  className="text-xs text-[#64A70B] hover:underline disabled:opacity-50"
                  data-testid="mark-all-read"
                >
                  <CheckCheck size={16} className="inline mr-1" />
                  Marcar todas
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-gray-800 rounded"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                <Bell size={48} className="mx-auto mb-3 opacity-50" />
                <p>No hay notificaciones</p>
              </div>
            ) : (
              notifications.map((notif, index) => (
                <div
                  key={notif.notification_id}
                  className={`p-4 border-b border-gray-800 hover:bg-gray-800/50 transition-colors ${
                    !notif.read ? "bg-gray-800/30" : ""
                  } border-l-2 ${getPriorityColor(notif.priority)}`}
                  data-testid={`notification-${index}`}
                >
                  <div className="flex gap-3 items-start">
                    <div className="flex-shrink-0 mt-1">{getIcon(notif.type)}</div>
                    <div className="flex-1 min-w-0 overflow-hidden">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-semibold text-sm break-words flex-1">{notif.title}</h4>
                        {!notif.read && (
                          <button
                            onClick={() => markAsRead(notif.notification_id)}
                            className="flex-shrink-0 text-[#64A70B] hover:text-[#7BC90D]"
                            title="Marcar como leída"
                          >
                            <Check size={16} />
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-gray-400 mt-1 break-words">{notif.message}</p>
                      <div className="flex items-center justify-between mt-2 gap-2">
                        <span className="text-xs text-gray-500 truncate">
                          {new Date(notif.created_at).toLocaleString()}
                        </span>
                        {notif.action_url && (
                          <a
                            href={notif.action_url}
                            className="text-xs text-[#64A70B] hover:underline whitespace-nowrap flex-shrink-0"
                          >
                            Ver detalles →
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        ></div>
      )}
    </div>
  );
};

export default NotificationCenter;