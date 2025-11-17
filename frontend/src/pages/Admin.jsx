import React, { useState, useEffect } from "react";
import { Users, UserPlus, Shield, Key, Edit2, Trash2, Save, X, Eye, EyeOff, Copy, Database } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const ROLES = {
  ADMIN: {
    name: "Administrador",
    color: "purple",
    permissions: {
      dashboard: { view: true, edit: true },
      pedidos: { view: true, edit: true, create: true, delete: true },
      planner: { view: true, edit: true },
      analysis: { view: true, edit: true },
      analytics: { view: true, edit: true },
      admin: { view: true, edit: true },
      production: { view: true, edit: true },
      materials: { view: true, edit: true }
    }
  },
  MANAGER: {
    name: "Manager",
    color: "blue",
    permissions: {
      dashboard: { view: true, edit: false },
      pedidos: { view: true, edit: true, create: true, delete: false },
      planner: { view: true, edit: true },
      analysis: { view: true, edit: false },
      analytics: { view: true, edit: false },
      admin: { view: false, edit: false },
      production: { view: true, edit: true },
      materials: { view: true, edit: true }
    }
  },
  OPERATOR: {
    name: "Operador",
    color: "green",
    permissions: {
      dashboard: { view: true, edit: false },
      pedidos: { view: true, edit: false, create: false, delete: false },
      planner: { view: true, edit: false },
      analysis: { view: false, edit: false },
      analytics: { view: false, edit: false },
      admin: { view: false, edit: false },
      production: { view: true, edit: true },
      materials: { view: true, edit: false }
    }
  },
  COMMERCIAL: {
    name: "Comercial",
    color: "yellow",
    permissions: {
      dashboard: { view: true, edit: false },
      pedidos: { view: true, edit: true, create: true, delete: false },
      planner: { view: true, edit: false },
      analysis: { view: false, edit: false },
      analytics: { view: false, edit: false },
      admin: { view: false, edit: false },
      production: { view: false, edit: false },
      materials: { view: false, edit: false }
    }
  }
};

const MODULES = [
  { key: "dashboard", name: "Dashboard" },
  { key: "pedidos", name: "Pedidos" },
  { key: "planner", name: "Planificador" },
  { key: "analysis", name: "Análisis" },
  { key: "analytics", name: "Analytics+" },
  { key: "production", name: "Producción" },
  { key: "materials", name: "Materiales" },
  { key: "admin", name: "Administración" }
];

const AdminNew = () => {
  const [users, setUsers] = useState([
    { id: 1, username: "admin", email: "admin@hidroconta.com", role: "ADMIN", active: true, password: "Admin123!" },
    { id: 2, username: "carlos.garcia", email: "carlos@hidroconta.com", role: "MANAGER", active: true, password: "Carlos123!" },
    { id: 3, username: "operador", email: "operador@hidroconta.com", role: "OPERATOR", active: true, password: "Operador123!" }
  ]);
  
  const [editingUser, setEditingUser] = useState(null);
  const [newUser, setNewUser] = useState({ username: "", email: "", password: "", role: "OPERATOR" });
  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [activeTab, setActiveTab] = useState("users"); // "users" o "permissions"
  const [selectedRole, setSelectedRole] = useState("ADMIN");
  const [showPassword, setShowPassword] = useState(false);
  const [rolePermissions, setRolePermissions] = useState(JSON.parse(JSON.stringify(ROLES))); // Copia editable

  const handleCreateUser = () => {
    if (!newUser.username || !newUser.email || !newUser.password) {
      alert("Por favor completa todos los campos");
      return;
    }

    const user = {
      id: users.length + 1,
      username: newUser.username,
      email: newUser.email,
      role: newUser.role,
      active: true
    };

    setUsers([...users, user]);
    setNewUser({ username: "", email: "", password: "", role: "OPERATOR" });
    setShowNewUserForm(false);
  };

  const handleEditUser = (user) => {
    setEditingUser({ ...user });
  };

  const handleSaveEdit = () => {
    setUsers(users.map(u => u.id === editingUser.id ? editingUser : u));
    setEditingUser(null);
  };

  const handleDeleteUser = (userId) => {
    if (window.confirm("¿Estás seguro de eliminar este usuario?")) {
      setUsers(users.filter(u => u.id !== userId));
    }
  };

  const toggleUserStatus = (userId) => {
    setUsers(users.map(u => u.id === userId ? { ...u, active: !u.active } : u));
  };

  const getRoleColor = (role) => {
    const colors = {
      purple: "bg-purple-500/20 text-purple-400 border-purple-500/30",
      blue: "bg-blue-500/20 text-blue-400 border-blue-500/30",
      green: "bg-green-500/20 text-green-400 border-green-500/30",
      yellow: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
    };
    return colors[ROLES[role]?.color] || colors.green;
  };

  return (
    <div className="space-y-8 fade-in">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold mb-2">Panel de Administración</h1>
          <p className="text-gray-400">Gestión de usuarios, roles y permisos</p>
        </div>
        <a
          href="/admin/schema"
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all"
        >
          <Database size={18} />
          Ver Esquema BD
        </a>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Users className="text-[#64A70B]" size={24} />
            <div>
              <p className="text-2xl font-bold">{users.length}</p>
              <p className="text-sm text-gray-400">Usuarios Totales</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Shield className="text-blue-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{Object.keys(ROLES).length}</p>
              <p className="text-sm text-gray-400">Roles Definidos</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Users className="text-green-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{users.filter(u => u.active).length}</p>
              <p className="text-sm text-gray-400">Usuarios Activos</p>
            </div>
          </div>
        </div>
        <div className="glass-effect p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <Key className="text-purple-400" size={24} />
            <div>
              <p className="text-2xl font-bold">{MODULES.length}</p>
              <p className="text-sm text-gray-400">Módulos Sistema</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-gray-700">
        <button 
          onClick={() => setActiveTab("users")}
          className={`px-4 py-2 border-b-2 font-semibold transition-colors ${
            activeTab === "users"
              ? "border-[#64A70B] text-[#64A70B]"
              : "border-transparent text-gray-400 hover:text-white"
          }`}
        >
          Usuarios
        </button>
        <button 
          onClick={() => {
            setActiveTab("permissions");
            setSelectedRole("ADMIN");
          }}
          className={`px-4 py-2 border-b-2 font-semibold transition-colors ${
            activeTab === "permissions"
              ? "border-[#64A70B] text-[#64A70B]"
              : "border-transparent text-gray-400 hover:text-white"
          }`}
        >
          Permisos por Rol
        </button>
      </div>

      {/* Users Management */}
      {activeTab === "users" && (
      <div className="glass-effect p-6 rounded-2xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Gestión de Usuarios</h2>
          <button
            onClick={() => setShowNewUserForm(!showNewUserForm)}
            className="flex items-center gap-2 bg-gradient-to-r from-[#003E51] to-[#64A70B] px-4 py-2 rounded-lg hover:opacity-90 transition-opacity"
          >
            <UserPlus size={18} />
            Nuevo Usuario
          </button>
        </div>

        {/* New User Form */}
        {showNewUserForm && (
          <div className="bg-gray-800/50 p-4 rounded-xl mb-6">
            <h3 className="text-lg font-semibold mb-4">Crear Nuevo Usuario</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Usuario"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                className="bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white"
              />
              <input
                type="email"
                placeholder="Email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white"
              />
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Contraseña"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  className="bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white w-full pr-10"
                />
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                className="bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white"
              >
                {Object.entries(ROLES).map(([key, role]) => (
                  <option key={key} value={key}>{role.name}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={handleCreateUser}
                className="flex items-center gap-2 bg-green-600 px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
                <Save size={18} />
                Crear Usuario
              </button>
              <button
                onClick={() => {
                  setShowNewUserForm(false);
                  setNewUser({ username: "", email: "", password: "", role: "OPERATOR" });
                }}
                className="flex items-center gap-2 bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
              >
                <X size={18} />
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4">Usuario</th>
                <th className="text-left py-3 px-4">Email</th>
                <th className="text-left py-3 px-4">Contraseña</th>
                <th className="text-left py-3 px-4">Rol</th>
                <th className="text-left py-3 px-4">Estado</th>
                <th className="text-right py-3 px-4">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-gray-800 hover:bg-gray-800/30">
                  <td className="py-3 px-4">
                    {editingUser?.id === user.id ? (
                      <input
                        type="text"
                        value={editingUser.username}
                        onChange={(e) => setEditingUser({ ...editingUser, username: e.target.value })}
                        className="bg-gray-900 border border-gray-700 rounded px-2 py-1 text-white w-full"
                      />
                    ) : (
                      <span className="font-medium">{user.username}</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {editingUser?.id === user.id ? (
                      <input
                        type="email"
                        value={editingUser.email}
                        onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                        className="bg-gray-900 border border-gray-700 rounded px-2 py-1 text-white w-full"
                      />
                    ) : (
                      <span className="text-gray-400">{user.email}</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <code className="bg-gray-900 px-3 py-1 rounded text-sm text-green-400 font-mono select-all">
                        {user.password}
                      </code>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(user.password);
                          const btn = event.target.closest('button');
                          const originalText = btn.innerHTML;
                          btn.innerHTML = '✓';
                          setTimeout(() => {
                            btn.innerHTML = originalText;
                          }, 1000);
                        }}
                        className="p-2 bg-blue-600/20 text-blue-400 rounded hover:bg-blue-600/30 transition-colors"
                        title="Copiar contraseña"
                      >
                        <Copy size={14} />
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {editingUser?.id === user.id ? (
                      <select
                        value={editingUser.role}
                        onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                        className="bg-gray-900 border border-gray-700 rounded px-2 py-1 text-white"
                      >
                        {Object.entries(ROLES).map(([key, role]) => (
                          <option key={key} value={key}>{role.name}</option>
                        ))}
                      </select>
                    ) : (
                      <span className={`px-3 py-1 rounded-full text-xs border ${getRoleColor(user.role)}`}>
                        {ROLES[user.role]?.name}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => toggleUserStatus(user.id)}
                      className={`px-3 py-1 rounded-full text-xs ${
                        user.active 
                          ? "bg-green-500/20 text-green-400" 
                          : "bg-gray-500/20 text-gray-400"
                      }`}
                    >
                      {user.active ? "Activo" : "Inactivo"}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-2">
                      {editingUser?.id === user.id ? (
                        <>
                          <button
                            onClick={handleSaveEdit}
                            className="p-2 bg-green-600 rounded-lg hover:bg-green-700 transition-colors"
                          >
                            <Save size={16} />
                          </button>
                          <button
                            onClick={() => setEditingUser(null)}
                            className="p-2 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors"
                          >
                            <X size={16} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => handleEditUser(user)}
                            className="p-2 bg-blue-600/20 text-blue-400 rounded-lg hover:bg-blue-600/30 transition-colors"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="p-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Permissions Matrix */}
      {activeTab === "permissions" && (
      <div className="glass-effect p-6 rounded-2xl">
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-4">Matriz de Permisos por Rol</h2>
          <div className="flex gap-2">
            {Object.entries(ROLES).map(([key, role]) => (
              <button
                key={key}
                onClick={() => setSelectedRole(key)}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  selectedRole === key
                    ? `${getRoleColor(key)} border`
                    : "bg-gray-800 text-gray-400 hover:text-white"
                }`}
              >
                {role.name}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4">Módulo</th>
                <th className="text-center py-3 px-4">Ver</th>
                <th className="text-center py-3 px-4">Editar</th>
                <th className="text-center py-3 px-4">Crear</th>
                <th className="text-center py-3 px-4">Eliminar</th>
              </tr>
            </thead>
            <tbody>
              {MODULES.map((module) => {
                const perms = rolePermissions[selectedRole]?.permissions[module.key] || {};
                return (
                  <tr key={module.key} className="border-b border-gray-800 hover:bg-gray-800/30">
                    <td className="py-3 px-4 font-medium">{module.name}</td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={perms.view || false}
                        onChange={(e) => {
                          const newPermissions = JSON.parse(JSON.stringify(rolePermissions));
                          if (!newPermissions[selectedRole].permissions[module.key]) {
                            newPermissions[selectedRole].permissions[module.key] = {};
                          }
                          newPermissions[selectedRole].permissions[module.key].view = e.target.checked;
                          setRolePermissions(newPermissions);
                        }}
                        className="w-4 h-4 cursor-pointer accent-green-500"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={perms.edit || false}
                        onChange={(e) => {
                          const newPermissions = JSON.parse(JSON.stringify(rolePermissions));
                          if (!newPermissions[selectedRole].permissions[module.key]) {
                            newPermissions[selectedRole].permissions[module.key] = {};
                          }
                          newPermissions[selectedRole].permissions[module.key].edit = e.target.checked;
                          setRolePermissions(newPermissions);
                        }}
                        className="w-4 h-4 cursor-pointer accent-green-500"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={perms.create || false}
                        onChange={(e) => {
                          const newPermissions = JSON.parse(JSON.stringify(rolePermissions));
                          if (!newPermissions[selectedRole].permissions[module.key]) {
                            newPermissions[selectedRole].permissions[module.key] = {};
                          }
                          newPermissions[selectedRole].permissions[module.key].create = e.target.checked;
                          setRolePermissions(newPermissions);
                        }}
                        className="w-4 h-4 cursor-pointer accent-green-500"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={perms.delete || false}
                        onChange={(e) => {
                          const newPermissions = JSON.parse(JSON.stringify(rolePermissions));
                          if (!newPermissions[selectedRole].permissions[module.key]) {
                            newPermissions[selectedRole].permissions[module.key] = {};
                          }
                          newPermissions[selectedRole].permissions[module.key].delete = e.target.checked;
                          setRolePermissions(newPermissions);
                        }}
                        className="w-4 h-4 cursor-pointer accent-green-500"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {/* Guardar cambios */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={() => {
              alert("Permisos guardados correctamente (mock - en producción se guardarían en BD)");
            }}
            className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-6 py-3 rounded-lg transition-all"
          >
            <Save size={18} />
            Guardar Cambios de Permisos
          </button>
        </div>
      </div>
      )}
    </div>
  );
};

export default AdminNew;
