# 🔍 Guía de Filtros Avanzados - Sistema ENIGMA

## Nuevo Sistema de Filtros con Operadores

Todas las tablas del sistema ahora incluyen **filtros avanzados con operadores de comparación** en cada columna.

---

## 📊 Operadores Disponibles

| Símbolo | Operador | Descripción | Tipo de Dato |
|---------|----------|-------------|--------------|
| **⊃** | Contiene | Busca texto contenido (por defecto) | Texto/Número |
| **=** | Igual | Valor exactamente igual | Texto/Número |
| **≠** | Distinto | Valor diferente | Texto/Número |
| **>** | Mayor que | Valor mayor | Números |
| **≥** | Mayor o igual | Valor mayor o igual | Números |
| **<** | Menor que | Valor menor | Números |
| **≤** | Menor o igual | Valor menor o igual | Números |

---

## 💡 Ejemplos de Uso

### 1. **Búsqueda de Texto (Operador: ⊃)**
- **Ejemplo:** En columna "Descripción" → `⊃` + `Válvula`
- **Resultado:** Muestra todos los artículos que contengan "Válvula" en su descripción

### 2. **Filtro Exacto (Operador: =)**
- **Ejemplo:** En columna "Estado" → `=` + `ACTIVO`
- **Resultado:** Solo muestra registros con estado exactamente "ACTIVO"

### 3. **Excluir Valores (Operador: ≠)**
- **Ejemplo:** En columna "Proveedor" → `≠` + `Proveedor A`
- **Resultado:** Muestra todos excepto "Proveedor A"

### 4. **Comparación Numérica Mayor (Operador: >)**
- **Ejemplo:** En columna "Stock" → `>` + `100`
- **Resultado:** Solo artículos con stock mayor a 100 unidades

### 5. **Comparación Mayor o Igual (Operador: ≥)**
- **Ejemplo:** En columna "Cantidad" → `≥` + `50`
- **Resultado:** Órdenes con cantidad mayor o igual a 50

### 6. **Comparación Menor (Operador: <)**
- **Ejemplo:** En columna "Stock Mínimo" → `<` + `20`
- **Resultado:** Artículos con stock mínimo menor a 20

### 7. **Comparación Menor o Igual (Operador: ≤)**
- **Ejemplo:** En columna "Balance" → `≤` + `0`
- **Resultado:** Artículos con balance negativo o cero

---

## 🎯 Casos de Uso Prácticos

### **Stock Balance**
1. **Artículos con stock bajo:**
   - Columna "Stock Actual" → `<` + `10`
   
2. **Artículos con compras pendientes:**
   - Columna "Compras Pendientes" → `>` + `0`

3. **Artículos con balance negativo:**
   - Columna "Balance" → `<` + `0`

### **Pedidos de Compra**
1. **Pedidos con cantidades grandes:**
   - Columna "Cantidad" → `>` + `1000`

2. **Pedidos parcialmente recibidos:**
   - Columna "Pendiente" → `>` + `0`

3. **Buscar artículo específico:**
   - Columna "Código Art." → `=` + `ART-001`

### **Órdenes de Fabricación**
1. **Órdenes con progreso bajo:**
   - Columna "Progreso" → `<` + `50`

2. **Órdenes prioritarias:**
   - Columna "Prioridad" → `≤` + `3`

3. **Órdenes sin producir:**
   - Columna "Fabricada" → `=` + `0`

---

## 🔄 Combinación de Filtros

Los filtros se pueden **combinar entre columnas** con lógica **AND**:

### Ejemplo Completo:
- **Columna "Stock Actual"** → `<` + `100`
- **Columna "Estado"** → `=` + `CRÍTICO`
- **Columna "Almacén"** → `⊃` + `Principal`

**Resultado:** Artículos con stock bajo, en estado crítico, del almacén principal.

---

## ⚙️ Funcionalidad Automática

- **Detección automática de tipo:** El sistema detecta si el valor es numérico o texto y aplica la comparación correcta
- **Búsqueda global adicional:** La barra superior sigue disponible para búsqueda rápida en todas las columnas
- **Resultados en tiempo real:** Los filtros se aplican instantáneamente

---

## 📋 Tablas con Filtros Avanzados

✅ **Stock Balance** - 10 columnas filtrables con operadores
✅ **Pedidos de Compra** - 13 columnas filtrables con operadores  
✅ **Pedidos de Venta** - Todas las columnas con operadores
✅ **Órdenes de Fabricación** - 11 columnas filtrables con operadores
✅ **Estructuras (BOM)** - 6 columnas filtrables con operadores

---

## 🎨 Interfaz Visual

Cada columna tiene dos elementos:
1. **Dropdown de operador** (izquierda) - Selector con símbolos matemáticos
2. **Input de valor** (derecha) - Campo para escribir el valor a filtrar

Ambos elementos son intuitivos y están siempre visibles debajo de los encabezados de columna.

---

## 💾 Persistencia

- Los filtros se mantienen mientras navegas en la misma página
- Se resetean al recargar la página o cambiar de módulo
- Puedes limpiar un filtro borrando el valor del input

---

**Sistema implementado:** 20 de Noviembre, 2024
**Versión:** 2.0 - Filtros Avanzados
