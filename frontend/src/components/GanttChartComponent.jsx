import React, { useEffect, useRef } from "react";
import { Gantt, Task, ViewMode, TaskListTable, TaskListTableDefault } from "gantt-task-react";
import "gantt-task-react/dist/index.css";

// Custom TaskListHeader sin columnas From y To
const TaskListHeader = ({ headerHeight }) => {
  return (
    <div style={{ 
      height: headerHeight,
      backgroundColor: '#374151',
      display: 'flex',
      alignItems: 'center',
      padding: '0 10px',
      color: '#f3f4f6',
      fontWeight: 600,
      borderBottom: '2px solid #4b5563'
    }}>
      <div style={{ width: '100%' }}>Orden de Producción</div>
    </div>
  );
};

// Custom TaskListTable sin columnas From y To
const TaskListTableComponent = (props) => {
  const { tasks, rowHeight, rowWidth, locale, headerHeight } = props;
  
  return (
    <div style={{ backgroundColor: '#1f2937' }}>
      <TaskListHeader headerHeight={headerHeight} />
      {tasks.map((task, index) => (
        <div
          key={task.id}
          style={{
            height: rowHeight,
            display: 'flex',
            alignItems: 'center',
            padding: '0 10px',
            backgroundColor: index % 2 === 0 ? '#1f2937' : '#111827',
            color: '#e5e7eb',
            fontSize: '13px',
            borderBottom: '1px solid #374151'
          }}
        >
          {task.name}
        </div>
      ))}
    </div>
  );
};

const GanttChartComponent = ({ tasks, viewMode = ViewMode.Month }) => {
  const ganttRef = useRef(null);
  
  useEffect(() => {
    // Ocultar las columnas From y To COMPLETAMENTE
    if (ganttRef.current) {
      const hideColumnsAndFixBackgrounds = () => {
        // 1. Ocultar columnas From y To
        const tables = ganttRef.current.querySelectorAll('table');
        tables.forEach(table => {
          // Ocultar headers (columnas 2 y 3)
          const allHeaders = table.querySelectorAll('thead th');
          if (allHeaders.length >= 3) {
            [allHeaders[1], allHeaders[2]].forEach(header => {
              if (header) {
                header.style.cssText = 'display:none!important;width:0!important;padding:0!important;margin:0!important;opacity:0!important;visibility:collapse!important;position:absolute!important;left:-9999px!important;';
              }
            });
          }
          
          // Ocultar celdas (columnas 2 y 3)
          const allRows = table.querySelectorAll('tbody tr');
          allRows.forEach(row => {
            const cells = row.querySelectorAll('td');
            if (cells.length >= 3) {
              [cells[1], cells[2]].forEach(cell => {
                if (cell) {
                  cell.style.cssText = 'display:none!important;width:0!important;padding:0!important;margin:0!important;opacity:0!important;visibility:collapse!important;position:absolute!important;left:-9999px!important;';
                }
              });
            }
            // Forzar fondo oscuro en la fila
            row.style.backgroundColor = '#1f2937';
          });
        });
        
        // 2. Forzar fondos oscuros en TODOS los elementos SVG (incluidas las franjas del grid)
        const svgs = ganttRef.current.querySelectorAll('svg');
        svgs.forEach(svg => {
          svg.style.backgroundColor = '#1f2937';
          
          // Cambiar TODOS los rectángulos a fondo oscuro EXCEPTO las barras de tareas
          const allRects = svg.querySelectorAll('rect');
          allRects.forEach(rect => {
            const fill = rect.getAttribute('fill');
            const fillStyle = rect.style.fill;
            
            // Lista de colores que son de barras de tareas (no cambiar estos)
            const taskColors = ['#0891b2', '#3b82f6', '#8b5cf6', '#f59e0b', '#22c55e', '#06b6d4', '#64A70B', 'rgb(8, 145, 178)', 'rgb(59, 130, 246)', 'rgb(139, 92, 246)', 'rgb(245, 158, 11)', 'rgb(34, 197, 94)'];
            const isTaskBar = taskColors.some(color => fill?.includes(color) || fillStyle?.includes(color));
            
            // Si NO es una barra de tarea, cambiar a fondo oscuro
            if (!isTaskBar) {
              rect.setAttribute('fill', '#1f2937');
              rect.style.fill = '#1f2937';
            }
          });
        });
      };
      
      // Ejecutar múltiples veces
      const timeouts = [0, 100, 300, 600, 1000, 1500];
      timeouts.forEach(delay => setTimeout(hideColumnsAndFixBackgrounds, delay));
      
      // MutationObserver para cambios dinámicos
      const observer = new MutationObserver(hideColumnsAndFixBackgrounds);
      observer.observe(ganttRef.current, { 
        childList: true, 
        subtree: true, 
        attributes: true,
        attributeFilter: ['style', 'class']
      });
      
      return () => observer.disconnect();
    }
  }, [tasks, viewMode]);
  // Función para formatear fechas a DD/MM/YYYY
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Convertir datos del backend al formato de gantt-task-react
  const ganttTasks = tasks.map((task) => {
    const startDate = new Date(task.start);
    const endDate = new Date(task.end);
    const dateRange = `(${formatDate(task.start)} - ${formatDate(task.end)})`;
    
    return {
      id: task.id,
      name: `${task.name} ${dateRange}`,
      start: startDate,
      end: endDate,
      progress: task.progress,
      type: "task",
      project: task.article_code || "",
      dependencies: task.dependencies || [],
      styles: getTaskStyles(task.status, task.priority)
    };
  });

  const handleTaskClick = (task) => {
    console.log("Task clicked:", task);
  };

  const handleTaskChange = (task) => {
    console.log("Task changed:", task);
  };

  return (
    <div ref={ganttRef} className="gantt-container-dark" style={{ maxWidth: "100%", overflowX: "auto", backgroundColor: "#1f2937" }}>
      {ganttTasks.length > 0 ? (
        <div style={{ backgroundColor: "#1f2937", minHeight: "400px" }}>
          <Gantt
            tasks={ganttTasks}
            viewMode={viewMode}
            onDateChange={handleTaskChange}
            onProgressChange={handleTaskChange}
            onClick={handleTaskClick}
            locale="es"
            listCellWidth="350px"
            columnWidth={viewMode === ViewMode.Month ? 350 : 65}
            barBackgroundColor="#0891b2"
            barProgressColor="#64A70B"
            barBackgroundSelectedColor="#0e7490"
            arrowColor="#64A70B"
            fontSize="14px"
            fontFamily="Inter, sans-serif"
            barCornerRadius={4}
            handleWidth={10}
            todayColor="rgba(100, 167, 11, 0.3)"
            TaskListTable={TaskListTableComponent}
            TaskListHeader={TaskListHeader}
          />
        </div>
      ) : (
        <div className="text-center py-12 text-gray-400">
          No hay tareas disponibles para mostrar
        </div>
      )}
    </div>
  );
};

const getTaskStyles = (status, priority) => {
  let backgroundColor = "#0891b2"; // Cyan brillante
  let progressColor = "#64A70B"; // Verde marca

  // Colores brillantes según estado para mejor contraste en fondo oscuro
  if (status === "COMPLETED") {
    backgroundColor = "#22c55e"; // Verde brillante
    progressColor = "#16a34a";
  } else if (status === "IN_PROGRESS") {
    backgroundColor = "#3b82f6"; // Azul brillante
    progressColor = "#2563eb";
  } else if (status === "PAUSED") {
    backgroundColor = "#f59e0b"; // Naranja brillante
    progressColor = "#d97706";
  } else if (status === "PLANNED") {
    backgroundColor = "#8b5cf6"; // Púrpura brillante
    progressColor = "#7c3aed";
  } else if (status === "LAUNCHED") {
    backgroundColor = "#06b6d4"; // Cyan para lanzadas
    progressColor = "#0891b2";
  }

  // Borde según prioridad - más brillante
  let borderColor = "#64A70B";
  if (priority === "HIGH" || priority > 7) {
    borderColor = "#ef4444"; // Rojo brillante
  } else if (priority === "LOW" || priority < 4) {
    borderColor = "#10b981"; // Verde brillante
  }

  return {
    backgroundColor,
    progressColor,
    borderColor,
    borderWidth: 2
  };
};

export default GanttChartComponent;
