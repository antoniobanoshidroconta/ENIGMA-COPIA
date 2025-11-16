# 📋 LISTADO DE TAREAS - HIDROCONTA ENIGMA ERP

## ✅ COMPLETADAS

1. **Login - Texto Footer**: Cambiado "Sistema de Gestión Empresarial" por "ENIGMA"
2. **Dashboard - Datos Económicos**: Eliminado resumen financiero
3. **Sidebar - Logo**: Cambiado logo Hidroconta por texto "ENIGMA"
4. **OF - Icono**: Cambiado de engranaje (Settings) a llave fija (Wrench)
5. **Botones Carga CSV**: Añadidos en Pedidos Venta y Balance Stock
6. **Etiquetas Filtros**: Agregadas etiquetas de columna sobre desplegables
7. **Compras - Líneas**: Cambiado de vista de pedidos a líneas individuales
8. **Compras - Envío Confirmado**: Campo agregado y filtrable
9. **Compras - Sin Datos Económicos**: Eliminado TotalAmount y resumen financiero

---

## 🔄 EN PROGRESO

### PRIORIDAD ALTA
- [x] **Botones de carga CSV** - Añadir en Pedidos Venta y Balance Stock ✅
- [x] **Etiquetas sobre filtros** - Mostrar nombre de columna sobre desplegables ✅
- [x] **Compras - Vista de Líneas** - Cambiar de pedidos a líneas individuales + envío confirmado ✅
- [x] **Eliminar datos económicos** - Quitar TotalAmount de Compras ✅

### PRIORIDAD MEDIA
- [ ] **Responsables en Pedidos de Venta** - Campo ya existe en backend (/order_tracking/{id}/line/{line_id}/manager), necesita UI:
  * Agregar columna "Responsable" en OrdersList
  * Modal/dropdown para cambiar responsable (solo ADMIN)
  * Mostrar responsable actual en OrderTracking
- [ ] **Desglose líneas Pedidos Venta** - Expandir para ver líneas + partir/unir entregas:
  * Botón expandir/colapsar en cada pedido
  * Vista de líneas detallada
  * Funcionalidad partir entregas (requiere nuevo endpoint)
  * Funcionalidad unir entregas (requiere nuevo endpoint)
- [ ] **Vista PowerBI Admin** - Diagrama relaciones tablas y columnas:
  * Nueva página en Admin
  * Visualización tipo diagrama de red (React Flow o similar)
  * Datos de tablas desde CSV de esquema
  * Interactivo: click en tabla muestra columnas y relaciones

### PRIORIDAD BAJA (Funcionalidades Avanzadas)
- [ ] **Cronograma Gantt** - Planificador con barras temporales estilo imagen adjunta:
  * Componente Gantt Chart (react-gantt-chart o similar)
  * Datos de órdenes de fabricación con fechas
  * Control "OK Material para Fabricar" con checkpoints
  * Control "OK para Fabricar" con checkpoints
  * Basado en datos de llegadas de compras
  * Basado en tiempos de fabricación de OF
  * Vista mensual con barras de duración
  * Hitos (HITO) marcados con diamantes
- [ ] **Propuesta compra IA** - Sugerencias basadas en histórico en Balance Stock:
  * Análisis de necesidad neta
  * Propuesta de IA por histórico de consumo
  * Requiere integración Gemini API (pendiente API key)
  * Cálculo de punto de reorden inteligente
  * Predicción de demanda futura

---

## ❌ BLOQUEADAS / NO POSIBLES

_(Ninguna por ahora)_

---

**Última actualización**: 2025-11-16 21:15

## 📊 PROGRESO
- ✅ Completadas: 9 tareas
- 🔄 En Progreso: 3 tareas (prioridad media)
- ⏳ Pendientes: 2 tareas (prioridad baja - avanzadas)
