# 📋 LISTADO DE TAREAS PENDIENTES - HIDROCONTA ENIGMA ERP

**Última revisión**: 2025-11-16 21:30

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

## ⚠️ DUDOSAS / NECESITAN ACLARACIÓN

### **D1. Tipo de Pedido OBRA / Día en Tabla Principal**
**Estado Actual**: 
- ✅ Campo `tipo_pedido` existe en modelo
- ✅ Se muestra en detalle del pedido (OrderTracking)
- ❓ NO ESTÁ en columna de tabla principal (OrdersList)

**PREGUNTA**: ¿Quieres agregar columna "Tipo" en la tabla principal de pedidos mostrando OBRA o DIA/DIA?

**Archivos afectados**: `/app/frontend/src/pages/OrdersList.jsx`

---

### **D2. Campo Comentarios (FACOrderSL_Comment) - Ubicación**
**Estado Actual**: 
- ✅ Campo existe en modelo backend
- ❓ NO ESTÁ visible en ninguna parte de la UI

**PREGUNTA**: ¿Dónde quieres ver los comentarios?
- Opción A: En detalle del pedido (OrderTracking) como sección dedicada
- Opción B: Como tooltip/popover en tabla principal
- Opción C: En ambos lugares

**Archivos afectados**: Depende de tu respuesta

---

### **D3. Estados de OF - Filtrar Creadas y Cerradas**
**Estado Actual**: 
- ✅ Icono cambiado a llave fija
- ✅ Todos los estados se muestran (CREATED, PLANNED, LAUNCHED, IN_PROGRESS, PAUSED, COMPLETED, CLOSED, CANCELLED)
- ❓ Mencionaste: "Las creadas y las cerradas no nos interesan"

**PREGUNTA**: ¿Quieres que filtre automáticamente para NO mostrar estados CREATED y CLOSED por defecto? ¿O solo ocultar las opciones del filtro?

**Archivos afectados**: `/app/frontend/src/pages/OrdenesFabricacion.jsx`

---

### **D4. Seguridad Tipo SonarQube**
**Estado Actual**: 
- ⚠️ Archivos de seguridad existen pero no están activos
- ⚠️ No hay validación de entrada completa
- ⚠️ No hay logging de auditoría

**PREGUNTA**: ¿Quieres que active toda la capa de seguridad ahora o lo dejamos para fase de producción?

**Consideraciones**: 
- Añade overhead de rendimiento
- Requiere configuración adicional
- Puede romper funcionalidad actual si hay validaciones estrictas

---

### **D5. Artículos Sobre/Bajo Balance en Dashboard**
**Estado Actual**: 
- ✅ KPIs de stock muestran: total_articles, critical, low, normal
- ❓ No estoy seguro si esto es lo que pedías con "sobre balance y por debajo"

**PREGUNTA**: ¿Te refieres a:
- Opción A: Artículos con stock por encima del máximo (sobrestock)?
- Opción B: Artículos con stock por debajo del mínimo (bajo stock)?
- Opción C: Diferencia entre stock real vs stock planificado?

**Archivos afectados**: `/app/frontend/src/pages/Dashboard.jsx`, `/app/backend/api/v1/endpoints/dashboard.py`

---

## 📊 RESUMEN NUMÉRICO

- ✅ **Completadas al 100%**: 9 tareas
- ❌ **Pendientes de desarrollo**: 8 tareas grandes
- ⚠️ **Necesitan aclaración**: 5 dudas

**Total original estimado**: ~22 tareas
**Progreso real**: ~41% completado

---

## 🎯 PRÓXIMOS PASOS SUGERIDOS

**Si quieres continuar desarrollo:**
1. Aclarar las 5 dudas (D1-D5)
2. Decidir prioridad entre las 8 tareas pendientes
3. ¿Empezar por lo más visible (Responsables UI, Desglose líneas) o por lo más complejo (Gantt, PowerBI)?

**Si quieres parar aquí:**
- Sistema funcional con 9 mejoras importantes completadas
- Archivo tracking mantenido para futuras fases
