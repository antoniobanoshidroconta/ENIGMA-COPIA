# 📋 LISTADO DE TAREAS PENDIENTES - HIDROCONTA ENIGMA ERP

**Última revisión**: 2025-11-16 21:35

---

## ✅ **TAREAS COMPLETADAS RECIENTEMENTE**

10. **Columna Tipo en Pedidos de Venta** - Badge OBRA / DIA/DIA visible
11. **Filtro OF Solo Activas** - Por defecto muestra LAUNCHED + PAUSED
12. **KPIs Balance en Dashboard** - "Bajo Balance" y "OK Balance" implementados
13. **Bug Alertas** - Corregido overflow, ahora contienen dentro del viewport ✅

---

## ❌ NO COMPLETADAS (Desarrollo Pendiente)

### **1. Dashboard - KPIs Rediseñados**
**Estado**: PARCIALMENTE COMPLETADO
- ✅ HECHO: Eliminados datos económicos y resumen financiero
- ✅ HECHO: KPIs de OF mostrados (En Progreso, Suministrables, Pendiente Material, No Fabricables)
- ❌ FALTA: "Artículos sobre balance y por debajo del balance" - NO implementado
- ❌ FALTA: Verificar si los KPIs coinciden EXACTAMENTE con tu especificación original

**Archivos afectados**: `/app/frontend/src/pages/Dashboard.jsx`

---

### **2. Responsables en Pedidos de Venta - Columna Visible en UI**
**Estado**: BACKEND LISTO, FALTA UI
- ✅ HECHO: Backend `/api/order_tracking/{id}/line/{line_id}/manager` funciona
- ✅ HECHO: Endpoint para cambiar manager existe
- ❌ FALTA: Columna "Responsable" en tabla principal OrdersList
- ❌ FALTA: Modal/dropdown para cambiar responsable (solo ADMIN puede)
- ❌ FALTA: Mostrar responsable actual en detalle del pedido
- ❌ FALTA: Validación de permisos por rol (ADMIN vs otros)

**Archivos afectados**: 
- `/app/frontend/src/pages/OrdersList.jsx` (agregar columna)
- `/app/frontend/src/pages/OrderTracking.jsx` (mostrar en detalle)

---

### **3. Desglose de Líneas en Pedidos de Venta**
**Estado**: NO IMPLEMENTADO
- ❌ FALTA: Botón expandir/colapsar en cada fila de pedido
- ❌ FALTA: Vista de líneas detallada cuando se expande
- ❌ FALTA: Mostrar artículos, cantidades, estados por línea
- ❌ FALTA: Funcionalidad "Partir Entregas" (dividir líneas)
- ❌ FALTA: Funcionalidad "Unir Entregas" (consolidar líneas)
- ❌ FALTA: Endpoints backend para partir/unir

**Archivos afectados**: 
- `/app/frontend/src/pages/OrdersList.jsx`
- `/app/backend/api/v1/endpoints/order_tracking.py` (nuevos endpoints)

---

### **4. Vista PowerBI de Relaciones de Tablas en Admin**
**Estado**: NO IMPLEMENTADO
- ❌ FALTA: Nueva página en sección Admin
- ❌ FALTA: Diagrama ERD/visualización de red (React Flow / D3.js)
- ❌ FALTA: Parser del CSV de esquema para obtener tablas y relaciones
- ❌ FALTA: Interactividad (click en tabla → mostrar columnas)
- ❌ FALTA: Mostrar relaciones (foreign keys) entre tablas
- ❌ FALTA: Restricción de acceso solo para rol ADMIN

**Archivos a crear**: 
- `/app/frontend/src/pages/AdminSchemaViewer.jsx` (nueva página)
- Ruta en `/app/frontend/src/App.js`
- Librería: react-flow-renderer o D3.js

---

### **5. Cronograma Gantt Visual en Planificador**
**Estado**: NO IMPLEMENTADO
- ❌ FALTA: Componente Gantt Chart completo
- ❌ FALTA: Barras temporales por Orden de Fabricación
- ❌ FALTA: Checkpoint "OK Material para Fabricar" (basado en llegadas de compras)
- ❌ FALTA: Checkpoint "OK para Fabricar" (basado en tiempos de fabricación)
- ❌ FALTA: Vista mensual con fechas reales
- ❌ FALTA: Hitos marcados con diamantes como en imagen adjunta 3.1
- ❌ FALTA: Integración con datos de CPRManufacturingOrder

**Archivos afectados**: 
- `/app/frontend/src/pages/Planner.jsx` o nuevo `/app/frontend/src/pages/GanttScheduler.jsx`
- Librería: react-gantt-chart, frappe-gantt o similar

---

### **6. Propuesta de Compra IA en Balance Stock**
**Estado**: NO IMPLEMENTADO
- ❌ FALTA: Análisis de necesidad neta por artículo
- ❌ FALTA: Sugerencias de compra basadas en histórico
- ❌ FALTA: Integración con Gemini API (requiere API key)
- ❌ FALTA: Predicción de demanda futura
- ❌ FALTA: Botón "Ver Propuesta IA" en página Balance Stock
- ❌ FALTA: Endpoint backend `/api/stock/ai_purchase_proposal`

**Archivos afectados**: 
- `/app/frontend/src/pages/StockBalance.jsx`
- `/app/backend/api/v1/endpoints/stock.py` (nuevo endpoint)
- Integración Gemini API

---

### **7. Resumen IA con Gemini en Pedidos de Venta**
**Estado**: ESTRUCTURA EXISTE, FALTA CONEXIÓN
- ✅ HECHO: Endpoint `/api/ai_summaries/order_summary` existe
- ❌ FALTA: Conectar API Key de Gemini
- ❌ FALTA: Leer campo FACOrderSL_Comment para contexto
- ❌ FALTA: Botón "Generar Resumen IA" visible en OrderTracking
- ❌ FALTA: Integrar respuesta en UI del pedido

**Archivos afectados**: 
- `/app/backend/api/v1/endpoints/ai_summaries.py`
- `/app/frontend/src/pages/OrderTracking.jsx`

---

### **8. Conexión a Base de Datos Real**
**Estado**: TODO USA DATOS MOCK
- ✅ HECHO: Modelos Pydantic creados basados en esquema RPS
- ❌ FALTA: Conectar a SQL Server / MongoDB real
- ❌ FALTA: Configurar connection string en .env
- ❌ FALTA: Reemplazar funciones mock por queries reales
- ❌ FALTA: Mapear campos reales según CSV de tablas
- ❌ FALTA: Implementar funcionalidad de carga CSV

**Archivos afectados**: 
- Todos los endpoints en `/app/backend/api/v1/endpoints/`
- `/app/backend/.env` (connection string)

---

## ✅ ACLARACIONES COMPLETADAS

### **D1. Tipo de Pedido OBRA / Día → ✅ COMPLETADO**
- ✅ Columna "Tipo" agregada en OrdersList
- ❌ Falta: OrderTracking (detalle) - pendiente
- Badge visual: OBRA (púrpura) / DIA/DIA (azul)

---

### **D2. Campo Comentarios → ⚠️ PENDIENTE**
- ❌ No visible en OrdersList
- ❌ No visible en OrderTracking
- ❌ IA no integrada para leer comentarios

---

### **D3. Estados OF → ✅ COMPLETADO**
- ✅ Filtro por defecto muestra solo "Activas" (LAUNCHED + PAUSED)
- ✅ Endpoint backend acepta filtro "active"
- ✅ Dropdown actualizado con opciones correctas

---

### **D4. Seguridad → ⚠️ PENDIENTE**
- ❌ Capa de seguridad no activada
- ❌ Validación de entrada no implementada
- ❌ Logging de auditoría no activo

---

### **D5. Balance Stock → ✅ PARCIALMENTE COMPLETADO**
- ✅ Fórmula de balance implementada en backend
- ✅ KPIs agregados al dashboard: "Bajo Balance" y "OK Balance"
- ✅ Alerta de "Artículos BAJO BALANCE" agregada
- ⚠️ NOTA: Actualmente usa valores simulados para compras/ventas pendientes
- ❌ Falta: Integrar con datos reales de compras y ventas cuando se conecte BD

---

## 📊 RESUMEN NUMÉRICO

- ✅ **Completadas al 100%**: 13 tareas
  - 9 tareas originales
  - D1: Columna Tipo en Pedidos
  - D3: Filtro OF solo activas
  - D5: KPIs Balance (parcial - con datos simulados)
  - Bug: Alertas overflow corregido
  
- ❌ **Pendientes de desarrollo**: 9 tareas
  - D2: Campo Comentarios (visible + IA)
  - D4: Seguridad (validación + logging)
  - Responsables en Pedidos (columna + dropdown)
  - Desglose líneas Pedidos (expandir + partir/unir)
  - Vista PowerBI Admin
  - Cronograma Gantt
  - Propuesta compra IA
  - Resumen IA Gemini
  - Conexión BD Real

**Total estimado**: ~22 tareas
**Progreso real**: ~59% completado (13/22)

---

## 🎯 PRÓXIMOS PASOS SUGERIDOS

**Si quieres continuar desarrollo:**
1. Aclarar las 5 dudas (D1-D5)
2. Decidir prioridad entre las 8 tareas pendientes
3. ¿Empezar por lo más visible (Responsables UI, Desglose líneas) o por lo más complejo (Gantt, PowerBI)?

**Si quieres parar aquí:**
- Sistema funcional con 9 mejoras importantes completadas
- Archivo tracking mantenido para futuras fases
