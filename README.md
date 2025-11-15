# ENIGMA v4.0 - Sistema de Planificación y Control de Producción

## 🎯 Descripción

ENIGMA v4.0 es un sistema empresarial completo de planificación de producción y gestión de inventario, construido con tecnología moderna y arquitectura escalable.

## ✨ Características Principales

### 📊 Dashboard
- KPIs en tiempo real (50 artículos, $5.6M inventario)
- Métricas de rendimiento (Rotación, Fill Rate, On-Time Delivery)
- Gráficos interactivos con Recharts
- Alertas y notificaciones

### 📅 Planificador (Gantt)
- Vista de calendario interactivo con órdenes de fabricación, ventas y compras
- Seguimiento de progreso en tiempo real
- Filtros dinámicos y escala de tiempo ajustable (7-90 días)
- Estados visuales por colores

### 📈 Análisis Avanzado
- **Análisis ABC**: 24 categoría A (80% valor), 13 B (15%), 12 C (5%)
- **Stock Muerto**: Identificación de items sin movimiento en 90 días
- **Scorecard de Proveedores**: Evaluación con métricas on-time y completion rate

### 🔍 Búsqueda
- Búsqueda global en artículos, pedidos y órdenes
- Filtros por tipo (Todo, Artículos, Pedidos, Fabricación)
- Resultados organizados con Accordions

### 🤖 ENIGMA AI Chat
- Asistente inteligente con **Gemini 2.0 Flash**
- Experto en planificación, inventario y producción
- Respuestas en español en tiempo real

### ⚙️ Administración
- Validador de integridad de datos
- Métricas del sistema (Uptime 99.9%, <100ms respuesta)
- Visualización de arquitectura del sistema

## 🏗️ Arquitectura

```
Frontend (React 19.2) → Backend (FastAPI 0.110) → MongoDB + Gemini AI
```

## 🚀 Ejecución

```bash
docker-compose up --build
```

Acceder a:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8001/api/docs

## 🔌 API Endpoints Principales

```
GET  /api/kpis                    # KPIs del sistema
GET  /api/production_status       # Estado de producción
GET  /api/gantt_data              # Datos para Gantt
GET  /api/abc_analysis            # Análisis ABC
GET  /api/dead_stock              # Stock muerto
GET  /api/supplier_scorecard      # Scorecard proveedores
GET  /api/search                  # Búsqueda global
POST /api/chatbot/query           # Chat con Gemini AI
```

## 🛠️ Stack Tecnológico

**Backend**: FastAPI, Python 3.11, Pydantic, MongoDB (Motor), JWT, Gemini AI
**Frontend**: React 19, Recharts, Shadcn/UI, Tailwind CSS, Lucide Icons
**IA**: Google Gemini 2.0 Flash (via Emergent LLM Key)

## 📊 Modelos de Datos (11 Entidades)

- GENWarehouse, Articulo, ArticleDetail
- STKStock, PediCompraCab/Lin, PediVentaCab/Lin
- FACOrderSL_Custom, OrdFabCab, MFOrdPedi, EscEstructura

## 🎨 Identidad Visual

- Azul: #003E51 | Verde: #64A70B
- Paleta moderna con gradientes controlados
- Fuentes: Space Grotesk + Inter
- Dark theme profesional

## 🔐 Seguridad

- JWT con 3 roles: ADMIN, USER, LECTOR
- Headers CSP, HSTS, X-Frame-Options
- CORS configurado
- Validación estricta de entrada

## 📝 Notas

- Datos mock sintéticos (preparado para SQL real)
- Arquitectura lista para producción
- Escalable y extensible

---

**ENIGMA v4.0** - Sistema empresarial de grado profesional
