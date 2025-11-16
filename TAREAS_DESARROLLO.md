# 📋 LISTADO DE TAREAS - HIDROCONTA ENIGMA ERP

## ✅ COMPLETADAS

1. **Login - Texto Footer**: Cambiado "Sistema de Gestión Empresarial" por "ENIGMA"
2. **Dashboard - Datos Económicos**: Eliminado resumen financiero
3. **Sidebar - Logo**: Cambiado logo Hidroconta por texto "ENIGMA"
4. **OF - Icono**: Cambiado de engranaje (Settings) a llave fija (Wrench)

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
- [ ] **Cronograma Gantt** - Planificador con barras temporales + OK Material + OK Fabricar
- [ ] **Propuesta compra IA** - Sugerencias basadas en histórico en Balance Stock

---

## ❌ BLOQUEADAS / NO POSIBLES

_(Ninguna por ahora)_

---

**Última actualización**: 2025-11-16 20:30
