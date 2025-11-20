# ENIGMA DB - Esquema de Colecciones MongoDB

## Base de Datos: `enigma_db`

---

## Colecciones y Relaciones

### 1. **articles** (Artículos Master)
Tabla maestra de todos los artículos del sistema.

**Campos:**
- `idArticle` → string (PK)
- `codCompany` → string
- `description` → string
- `productLine` → string
- `defaultUnit` → string
- `Attribute1` → string (Material-A, Material-B, etc.)
- `Attribute2` → string (Familia-X, Familia-Y, etc.)
- `Attribute3` → string (Serie-1, Serie-2, etc.)

**Relaciones:**
- Referenciado por: `stock`, `sales_orders`, `purchase_orders`, `manufacturing_orders`, `bom_structure`

---

### 2. **stock** (Inventario)
Stock actual por artículo y almacén.

**Campos:**
- `idStock` → string (PK)
- `IDArticle` → string (FK → articles.idArticle)
- `IDWarehouse` → string (FK → warehouses.idWarehouse)
- `Quantity` → number (cantidad actual)
- `MinimumStock` → number (stock mínimo)
- `Location` → string (ubicación física)
- `codCompany` → string

**Interconexiones:**
- `IDArticle` → Buscar descripción en `articles`
- `IDWarehouse` → Buscar nombre de almacén en `warehouses`
- Balance = Quantity - MinimumStock

---

### 3. **warehouses** (Almacenes)
Almacenes disponibles en el sistema.

**Campos:**
- `idWarehouse` → string (PK)
- `description` → string
- `available` → boolean

**Relaciones:**
- Referenciado por: `stock`

---

### 4. **sales_orders** (Pedidos de Venta / Líneas)
Líneas de pedidos de venta.

**Campos:**
- `idSOLine` → string (PK)
- `IDArticle` → string (FK → articles.idArticle)
- `Quantity` → number
- `deliveryDate` → date
- `deliveredQuantity` → number (opcional)
- `status` → string (PENDING, COMPLETED, etc.)
- `priority` → string (HIGH, NORMAL, LOW)

**Interconexiones:**
- `IDArticle` → Buscar descripción y atributos en `articles`
- `Quantity - deliveredQuantity` = Cantidad pendiente

**Relación con Balance:**
- Pedidos pendientes reducen disponibilidad de stock

---

### 5. **purchase_orders** (Pedidos de Compra / Líneas)
Líneas de pedidos de compra a proveedores.

**Campos:**
- `idPOLine` → string (PK)
- `IDArticle` → string (FK → articles.idArticle)
- `Quantity` → number
- `quantityReceived` → number
- `deliveryDate` → date
- `UnitPrice` → number (opcional)
- `IDSupplier` → string (opcional)

**Interconexiones:**
- `IDArticle` → Buscar descripción en `articles`
- `Quantity - quantityReceived` = Cantidad pendiente de recibir

**Relación con Balance:**
- Compras pendientes de recibir aumentan disponibilidad proyectada

---

### 6. **manufacturing_orders** (Órdenes de Fabricación)
Órdenes de producción planificadas o en curso.

**Campos:**
- `idMO` → string (PK)
- `IDArticle` → string (FK → articles.idArticle) - Artículo a fabricar
- `Quantity` → number - Cantidad a producir
- `startDate` → date
- `endDate` → date
- `status` → string (PLANNED, IN_PROGRESS, COMPLETED, etc.)
- `Priority` → number (1-10)
- `ProducedQuantity` → number (opcional)

**Interconexiones:**
- `IDArticle` → Buscar descripción en `articles`
- Consumo de componentes → Buscar en `bom_structure` qué componentes necesita
- `Quantity - ProducedQuantity` = Cantidad pendiente de fabricar

**Relación con Balance:**
- OF en curso consumen stock de componentes (vía BOM)

---

### 7. **bom_structure** (Bill of Materials - Estructura de Productos)
Define qué componentes necesita cada artículo padre.

**Campos:**
- `idParentArticle` → string (FK → articles.idArticle) - Artículo final
- `idChildArticle` → string (FK → articles.idArticle) - Componente necesario
- `quantity` → number - Cantidad de componente por unidad de padre

**Interconexiones:**
- `idParentArticle` → Artículo terminado (buscar en `articles`)
- `idChildArticle` → Componente necesario (buscar en `articles`)

**Ejemplo:**
```
idParentArticle: "ART001" (Bicicleta)
idChildArticle: "ART010" (Rueda)
quantity: 2
```
Significa: Para fabricar 1 Bicicleta se necesitan 2 Ruedas.

**Relación con Fabricación:**
- Para calcular materiales necesarios:
  1. Buscar OF activas (`manufacturing_orders`)
  2. Para cada OF, buscar su BOM (`bom_structure`)
  3. Multiplicar: `OF.Quantity * BOM.quantity` = Material necesario

---

### 8. **mo_tasks** (Tareas de Órdenes de Fabricación)
Tareas individuales dentro de una OF.

**Campos:**
- `idTask` → string (PK)
- `idMO` → string (FK → manufacturing_orders.idMO)
- `taskName` → string
- `startDate` → date
- `endDate` → date

**Interconexiones:**
- `idMO` → Buscar OF en `manufacturing_orders`

---

### 9. **mo_materials** (Materiales Consumidos por Tarea)
Materiales específicos consumidos en cada tarea de fabricación.

**Campos:**
- `idMaterialLine` → string (PK)
- `idTask` → string (FK → mo_tasks.idTask)
- `IDArticle` → string (FK → articles.idArticle)
- `quantityRequired` → number

**Interconexiones:**
- `idTask` → Buscar tarea en `mo_tasks`
- `IDArticle` → Buscar artículo en `articles`

---

## Flujo de Cálculo de Balance de Stock

### Fórmula Completa:
```
Stock Disponible = 
  Stock Actual (stock.Quantity)
  + Compras Pendientes (purchase_orders donde quantityReceived < Quantity)
  - Ventas Pendientes (sales_orders donde deliveredQuantity < Quantity)
  - Consumo Fabricación (manufacturing_orders * bom_structure)
  - Stock Mínimo (stock.MinimumStock)
```

### Ejemplo de Consulta Interconectada:

**Pregunta:** ¿Cuánto material "ART010" (Ruedas) necesito para las OF activas?

1. Buscar OF activas:
```javascript
manufacturing_orders.find({ status: { $in: ["PLANNED", "IN_PROGRESS"] } })
```

2. Para cada OF, buscar si usa el componente:
```javascript
bom_structure.find({ 
  idParentArticle: OF.IDArticle,
  idChildArticle: "ART010" 
})
```

3. Calcular consumo:
```javascript
OF.Quantity * BOM.quantity
```

4. Verificar stock disponible:
```javascript
stock.find({ IDArticle: "ART010" })
```

---

## Índices de Texto

**Todas las colecciones tienen índice de texto en todos los campos:**
```javascript
db.collection.createIndex({ "$**": "text" })
```

Esto permite búsqueda rápida con:
```javascript
db.collection.find({ $text: { $search: "término" } })
```

---

## Endpoints Disponibles

1. **POST /api/upload_csv** - Cargar datos CSV a cualquier colección
2. **GET /api/get_data?collection=X** - Obtener todos los datos de una colección
3. **GET /api/search?collection=X&query=Y** - Buscar texto en una colección
4. **GET /api/collections** - Info de todas las colecciones

---

## Próximos Pasos para Interconexión Total

1. **Crear vista consolidada de Balance** que consulte:
   - stock (actual)
   - purchase_orders (compras pendientes)
   - sales_orders (ventas pendientes)
   - manufacturing_orders + bom_structure (consumo fabricación)

2. **Calcular disponibilidad proyectada** considerando todas las fuentes

3. **Alertas automáticas** cuando:
   - Stock < Mínimo
   - Stock proyectado < Requerimientos
   - OF sin materiales suficientes
