import React, { useEffect, useRef } from "react";
import { Gantt, Task, ViewMode } from "gantt-task-react";
import "gantt-task-react/dist/index.css";

const GanttChartComponent = ({ tasks, viewMode = ViewMode.Month }) => {
  const ganttRef = useRef(null);
  
  useEffect(() => {
    // Ocultar las columnas From y To después de que el componente se monte
    if (ganttRef.current) {
      const hideColumns = () => {
        // Buscar todas las tablas dentro del Gantt
        const tables = ganttRef.current.querySelectorAll('table');
        tables.forEach(table => {
          // Ocultar headers From y To (columnas 2 y 3)
          const headers = table.querySelectorAll('thead tr:first-child th, thead tr th');
          if (headers.length > 0) {
            if (headers[1]) {
              headers[1].style.display = 'none';
              headers[1].style.width = '0';
              headers[1].style.visibility = 'hidden';
            }
            if (headers[2]) {
              headers[2].style.display = 'none';
              headers[2].style.width = '0';
              headers[2].style.visibility = 'hidden';
            }
          }
          
          // Ocultar celdas From y To en el tbody
          const rows = table.querySelectorAll('tbody tr');
          rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            if (cells.length > 0) {
              if (cells[1]) {
                cells[1].style.display = 'none';
                cells[1].style.width = '0';
                cells[1].style.visibility = 'hidden';
              }
              if (cells[2]) {
                cells[2].style.display = 'none';
                cells[2].style.width = '0';
                cells[2].style.visibility = 'hidden';
              }
            }
          });
        });
      };
      
      // Ejecutar múltiples veces para asegurar que se aplique
      setTimeout(hideColumns, 100);
      setTimeout(hideColumns, 500);
      setTimeout(hideColumns, 1000);
      
      // Observar cambios en el DOM para re-aplicar cuando sea necesario
      const observer = new MutationObserver(hideColumns);
      observer.observe(ganttRef.current, { childList: true, subtree: true });
      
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
            listCellWidth="200px"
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
