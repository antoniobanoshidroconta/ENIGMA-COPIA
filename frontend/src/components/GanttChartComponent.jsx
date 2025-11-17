import React from "react";
import { Gantt, Task, ViewMode } from "gantt-task-react";
import "gantt-task-react/dist/index.css";

const GanttChartComponent = ({ tasks, viewMode = ViewMode.Month }) => {
  // Convertir datos del backend al formato de gantt-task-react
  const ganttTasks = tasks.map((task) => {
    const startDate = new Date(task.start);
    const endDate = new Date(task.end);
    
    return {
      id: task.id,
      name: task.name,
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
    <div className="gantt-container" style={{ maxWidth: "100%", overflowX: "auto" }}>
      {ganttTasks.length > 0 ? (
        <Gantt
          tasks={ganttTasks}
          viewMode={viewMode}
          onDateChange={handleTaskChange}
          onProgressChange={handleTaskChange}
          onClick={handleTaskClick}
          locale="es"
          listCellWidth="200px"
          columnWidth={viewMode === ViewMode.Month ? 350 : 65}
          barBackgroundColor="#003E51"
          barProgressColor="#64A70B"
          barBackgroundSelectedColor="#002030"
          arrowColor="#64A70B"
          fontSize="14px"
          fontFamily="Inter, sans-serif"
        />
      ) : (
        <div className="text-center py-12 text-gray-400">
          No hay tareas disponibles para mostrar
        </div>
      )}
    </div>
  );
};

const getTaskStyles = (status, priority) => {
  let backgroundColor = "#003E51";
  let progressColor = "#64A70B";

  // Colores según estado
  if (status === "COMPLETED") {
    backgroundColor = "#22c55e";
    progressColor = "#16a34a";
  } else if (status === "IN_PROGRESS") {
    backgroundColor = "#3b82f6";
    progressColor = "#2563eb";
  } else if (status === "PAUSED") {
    backgroundColor = "#f59e0b";
    progressColor = "#d97706";
  } else if (status === "PLANNED") {
    backgroundColor = "#6366f1";
    progressColor = "#4f46e5";
  }

  // Borde según prioridad
  let borderColor = "#64A70B";
  if (priority === "HIGH") {
    borderColor = "#ef4444";
  } else if (priority === "LOW") {
    borderColor = "#10b981";
  }

  return {
    backgroundColor,
    progressColor,
    borderColor,
    borderWidth: 2
  };
};

export default GanttChartComponent;
