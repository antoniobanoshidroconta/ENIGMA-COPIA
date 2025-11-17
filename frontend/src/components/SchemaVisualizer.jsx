import React, { useCallback, useState } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
  EdgeLabelRenderer,
  BaseEdge,
  getStraightPath,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Database, Table2 } from 'lucide-react';

// Custom Edge con tooltip
const CustomEdge = ({ id, sourceX, sourceY, targetX, targetY, label, data }) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const [edgePath] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  const edgeCenterX = (sourceX + targetX) / 2;
  const edgeCenterY = (sourceY + targetY) / 2;

  return (
    <>
      <BaseEdge id={id} path={edgePath} />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${edgeCenterX}px,${edgeCenterY}px)`,
            pointerEvents: 'all',
          }}
          className="relative"
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
        >
          <div className="bg-gray-800 text-white px-2 py-1 rounded text-xs font-semibold border border-gray-600">
            {label}
          </div>
          {showTooltip && data?.relationship && (
            <div className="absolute top-full mt-1 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-3 py-2 rounded-lg shadow-xl border border-gray-700 text-xs whitespace-nowrap z-50">
              <div className="font-semibold text-blue-400 mb-1">Relación:</div>
              <div className="text-gray-300">{data.sourceTable} → {data.targetTable}</div>
              <div className="text-gray-400 mt-1">via {data.relationship}</div>
            </div>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
};

// Nodos y relaciones del esquema BD basado en el sistema ENIGMA
const initialNodes = [
  // Módulo CPR - Pedidos de Venta
  {
    id: 'FACOrder',
    type: 'default',
    data: { label: '📋 FACOrder\n(Pedidos Venta)' },
    position: { x: 50, y: 50 },
    style: { background: '#3b82f6', color: 'white', border: '2px solid #1d4ed8', padding: 10, borderRadius: 8, fontSize: 12 }
  },
  {
    id: 'FACOrderSL',
    type: 'default',
    data: { label: '📦 FACOrderSL\n(Líneas Pedido)' },
    position: { x: 50, y: 180 },
    style: { background: '#60a5fa', color: 'white', border: '2px solid #3b82f6', padding: 10, borderRadius: 8, fontSize: 12 }
  },
  {
    id: 'FACCustomer',
    type: 'default',
    data: { label: '👤 FACCustomer\n(Clientes)' },
    position: { x: 300, y: 50 },
    style: { background: '#8b5cf6', color: 'white', border: '2px solid #7c3aed', padding: 10, borderRadius: 8, fontSize: 12 }
  },

  // Módulo CPR - Órdenes de Fabricación
  {
    id: 'CPRManufacturingOrder',
    type: 'default',
    data: { label: '🏭 CPRManufacturingOrder\n(Órdenes Fabricación)' },
    position: { x: 50, y: 350 },
    style: { background: '#f59e0b', color: 'white', border: '2px solid #d97706', padding: 10, borderRadius: 8, fontSize: 12 }
  },
  {
    id: 'CPRMOLine',
    type: 'default',
    data: { label: '📄 CPRMOLine\n(Líneas OF)' },
    position: { x: 50, y: 480 },
    style: { background: '#fbbf24', color: 'white', border: '2px solid #f59e0b', padding: 10, borderRadius: 8, fontSize: 12 }
  },

  // Módulo PUR - Compras
  {
    id: 'PURPurchaseOrder',
    type: 'default',
    data: { label: '🛒 PURPurchaseOrder\n(Órdenes Compra)' },
    position: { x: 550, y: 50 },
    style: { background: '#10b981', color: 'white', border: '2px solid #059669', padding: 10, borderRadius: 8, fontSize: 12 }
  },
  {
    id: 'PURPurchaseLine',
    type: 'default',
    data: { label: '📋 PURPurchaseLine\n(Líneas Compra)' },
    position: { x: 550, y: 180 },
    style: { background: '#34d399', color: 'white', border: '2px solid #10b981', padding: 10, borderRadius: 8, fontSize: 12 }
  },
  {
    id: 'PURSupplier',
    type: 'default',
    data: { label: '🏢 PURSupplier\n(Proveedores)' },
    position: { x: 800, y: 50 },
    style: { background: '#8b5cf6', color: 'white', border: '2px solid #7c3aed', padding: 10, borderRadius: 8, fontSize: 12 }
  },

  // Módulo STK - Stock e Inventario
  {
    id: 'STKStock',
    type: 'default',
    data: { label: '📊 STKStock\n(Stock)' },
    position: { x: 300, y: 350 },
    style: { background: '#06b6d4', color: 'white', border: '2px solid #0891b2', padding: 10, borderRadius: 8, fontSize: 12 }
  },
  {
    id: 'STKWarehouse',
    type: 'default',
    data: { label: '🏭 STKWarehouse\n(Almacenes)' },
    position: { x: 300, y: 480 },
    style: { background: '#22d3ee', color: 'white', border: '2px solid #06b6d4', padding: 10, borderRadius: 8, fontSize: 12 }
  },

  // Módulo GEN - General (Artículos)
  {
    id: 'GENArticle',
    type: 'default',
    data: { label: '📦 GENArticle\n(Artículos)' },
    position: { x: 300, y: 220 },
    style: { background: '#ec4899', color: 'white', border: '2px solid #db2777', padding: 10, borderRadius: 8, fontSize: 12 }
  },

  // Estructuras de Producto (BOM)
  {
    id: 'CPRStructure',
    type: 'default',
    data: { label: '🔧 CPRStructure\n(Estructuras/BOM)' },
    position: { x: 550, y: 350 },
    style: { background: '#f97316', color: 'white', border: '2px solid #ea580c', padding: 10, borderRadius: 8, fontSize: 12 }
  },
  {
    id: 'CPRStructureComponent',
    type: 'default',
    data: { label: '⚙️ CPRStructureComponent\n(Componentes BOM)' },
    position: { x: 550, y: 480 },
    style: { background: '#fb923c', color: 'white', border: '2px solid #f97316', padding: 10, borderRadius: 8, fontSize: 12 }
  },
];

const initialEdges = [
  // Relaciones Pedidos de Venta
  { id: 'e1-2', source: 'FACOrder', target: 'FACOrderSL', type: 'custom', label: '1:N', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#3b82f6' }, data: { relationship: 'IDOrder', sourceTable: 'FACOrder', targetTable: 'FACOrderSL' } },
  { id: 'e1-3', source: 'FACOrder', target: 'FACCustomer', type: 'custom', label: 'N:1', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#8b5cf6' }, data: { relationship: 'IDCustomer', sourceTable: 'FACOrder', targetTable: 'FACCustomer' } },
  { id: 'e2-11', source: 'FACOrderSL', target: 'GENArticle', type: 'custom', label: 'N:1', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#ec4899' }, data: { relationship: 'IDArticle', sourceTable: 'FACOrderSL', targetTable: 'GENArticle' } },

  // Relaciones Órdenes de Fabricación
  { id: 'e4-5', source: 'CPRManufacturingOrder', target: 'CPRMOLine', type: 'custom', label: '1:N', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#f59e0b' }, data: { relationship: 'IDManufacturingOrder', sourceTable: 'CPRManufacturingOrder', targetTable: 'CPRMOLine' } },
  { id: 'e4-11', source: 'CPRManufacturingOrder', target: 'GENArticle', type: 'custom', label: 'N:1', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#ec4899' }, data: { relationship: 'IDArticle', sourceTable: 'CPRManufacturingOrder', targetTable: 'GENArticle' } },
  { id: 'e4-2', source: 'CPRManufacturingOrder', target: 'FACOrderSL', type: 'custom', label: 'N:1', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#60a5fa', strokeDasharray: '5,5' }, data: { relationship: 'IDOrderLine', sourceTable: 'CPRManufacturingOrder', targetTable: 'FACOrderSL' } },

  // Relaciones Compras
  { id: 'e6-7', source: 'PURPurchaseOrder', target: 'PURPurchaseLine', type: 'custom', label: '1:N', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#10b981' }, data: { relationship: 'IDOrder', sourceTable: 'PURPurchaseOrder', targetTable: 'PURPurchaseLine' } },
  { id: 'e6-8', source: 'PURPurchaseOrder', target: 'PURSupplier', type: 'custom', label: 'N:1', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#8b5cf6' }, data: { relationship: 'IDSupplier', sourceTable: 'PURPurchaseOrder', targetTable: 'PURSupplier' } },
  { id: 'e7-11', source: 'PURPurchaseLine', target: 'GENArticle', type: 'custom', label: 'N:1', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#ec4899' }, data: { relationship: 'IDArticle', sourceTable: 'PURPurchaseLine', targetTable: 'GENArticle' } },

  // Relaciones Stock
  { id: 'e9-10', source: 'STKStock', target: 'STKWarehouse', type: 'custom', label: 'N:1', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#06b6d4' }, data: { relationship: 'IDWarehouse', sourceTable: 'STKStock', targetTable: 'STKWarehouse' } },
  { id: 'e9-11', source: 'STKStock', target: 'GENArticle', type: 'custom', label: 'N:1', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#ec4899' }, data: { relationship: 'IDArticle', sourceTable: 'STKStock', targetTable: 'GENArticle' } },

  // Relaciones Estructuras
  { id: 'e12-13', source: 'CPRStructure', target: 'CPRStructureComponent', type: 'custom', label: '1:N', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#f97316' }, data: { relationship: 'IDStructure', sourceTable: 'CPRStructure', targetTable: 'CPRStructureComponent' } },
  { id: 'e12-11', source: 'CPRStructure', target: 'GENArticle', type: 'custom', label: 'N:1', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#ec4899' }, data: { relationship: 'IDArticle', sourceTable: 'CPRStructure', targetTable: 'GENArticle' } },
  { id: 'e13-11', source: 'CPRStructureComponent', target: 'GENArticle', type: 'custom', label: 'N:1', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: '#ec4899', strokeDasharray: '5,5' }, data: { relationship: 'IDArticleComponent', sourceTable: 'CPRStructureComponent', targetTable: 'GENArticle' } },
];

const edgeTypes = {
  custom: CustomEdge,
};

const SchemaVisualizer = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNode, setSelectedNode] = useState(null);

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge({ ...params, type: 'custom', markerEnd: { type: MarkerType.ArrowClosed } }, eds)),
    [setEdges],
  );

  const onNodeClick = useCallback((event, node) => {
    setSelectedNode(node);
  }, []);

  return (
    <div className="h-[calc(100vh-200px)] w-full bg-gray-900 rounded-2xl overflow-hidden border border-gray-700">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        fitView
        attributionPosition="bottom-left"
      >
        <Controls />
        <MiniMap 
          style={{ background: '#1f2937' }}
          nodeColor={(node) => node.style?.background || '#64A70B'}
        />
        <Background variant="dots" gap={12} size={1} color="#374151" />
      </ReactFlow>

      {selectedNode && (
        <div className="absolute top-4 right-4 glass-effect p-4 rounded-xl max-w-xs border border-gray-700">
          <div className="flex items-center gap-2 mb-2">
            <Table2 className="text-[#64A70B]" size={20} />
            <h4 className="font-bold text-white">Tabla Seleccionada</h4>
          </div>
          <p className="text-sm text-gray-300 mb-2">{selectedNode.data.label}</p>
          <button
            onClick={() => setSelectedNode(null)}
            className="text-xs text-gray-400 hover:text-white transition-colors"
          >
            Cerrar
          </button>
        </div>
      )}

      <div className="absolute bottom-4 left-4 glass-effect p-4 rounded-xl border border-gray-700">
        <div className="flex items-center gap-2 mb-3">
          <Database className="text-[#64A70B]" size={20} />
          <h4 className="font-bold text-white">Leyenda</h4>
        </div>
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-500 rounded"></div>
            <span className="text-gray-300">Pedidos Venta</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-orange-500 rounded"></div>
            <span className="text-gray-300">Fabricación</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <span className="text-gray-300">Compras</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-cyan-500 rounded"></div>
            <span className="text-gray-300">Stock</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-pink-500 rounded"></div>
            <span className="text-gray-300">Artículos</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-purple-500 rounded"></div>
            <span className="text-gray-300">Clientes/Proveedores</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SchemaVisualizer;
