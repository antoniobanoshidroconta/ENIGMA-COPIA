import React, { useState, useMemo } from "react";
import { ChevronUp, ChevronDown, Search } from "lucide-react";
import { sanitizeSearchQuery, escapeHtml } from "../utils/security";

const SortableTable = ({ 
  data, 
  columns, 
  onRowClick,
  rowTestId = "table-row"
}) => {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [searchTerm, setSearchTerm] = useState("");
  const [columnFilters, setColumnFilters] = useState({});
  const [columnOperators, setColumnOperators] = useState({}); // Operadores por columna

  // Sorting logic
  const sortedData = useMemo(() => {
    let sortableData = [...data];

    if (sortConfig.key) {
      sortableData.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];

        if (aValue === null || aValue === undefined) return 1;
        if (bValue === null || bValue === undefined) return -1;

        if (typeof aValue === "string") {
          return sortConfig.direction === "asc"
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        }

        if (sortConfig.direction === "asc") {
          return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        } else {
          return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
        }
      });
    }

    return sortableData;
  }, [data, sortConfig]);

  // Filter logic con sanitización y operadores
  const filteredData = useMemo(() => {
    // Sanitizar términos de búsqueda
    const sanitizedSearch = sanitizeSearchQuery(searchTerm);
    const sanitizedFilters = Object.fromEntries(
      Object.entries(columnFilters).map(([key, value]) => [key, sanitizeSearchQuery(value)])
    );
    
    return sortedData.filter((row) => {
      // Global search
      const matchesGlobalSearch = sanitizedSearch === "" || 
        columns.some(col => {
          const value = row[col.key];
          return value?.toString().toLowerCase().includes(sanitizedSearch.toLowerCase());
        });

      // Column-specific filters con operadores
      const matchesColumnFilters = Object.entries(sanitizedFilters).every(([key, filterValue]) => {
        if (!filterValue) return true;
        
        const cellValue = row[key];
        const operator = columnOperators[key] || "contains";
        
        // Detectar si es valor numérico
        const isNumeric = !isNaN(parseFloat(filterValue)) && isFinite(filterValue);
        const cellNumeric = !isNaN(parseFloat(cellValue)) && isFinite(cellValue);
        
        if (isNumeric && cellNumeric) {
          const numFilterValue = parseFloat(filterValue);
          const numCellValue = parseFloat(cellValue);
          
          switch(operator) {
            case "equals":
              return numCellValue === numFilterValue;
            case "not_equals":
              return numCellValue !== numFilterValue;
            case "greater":
              return numCellValue > numFilterValue;
            case "greater_equals":
              return numCellValue >= numFilterValue;
            case "less":
              return numCellValue < numFilterValue;
            case "less_equals":
              return numCellValue <= numFilterValue;
            case "contains":
            default:
              return cellValue?.toString().toLowerCase().includes(filterValue.toLowerCase());
          }
        } else {
          // Filtrado de texto
          const cellStr = cellValue?.toString().toLowerCase() || "";
          const filterStr = filterValue.toLowerCase();
          
          switch(operator) {
            case "equals":
              return cellStr === filterStr;
            case "not_equals":
              return cellStr !== filterStr;
            case "contains":
            default:
              return cellStr.includes(filterStr);
          }
        }
      });

      return matchesGlobalSearch && matchesColumnFilters;
    });
  }, [sortedData, searchTerm, columnFilters, columnOperators, columns]);

  const requestSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) {
      return <div className="w-4 h-4" />;
    }
    return sortConfig.direction === "asc" ? (
      <ChevronUp size={16} className="text-[#64A70B]" />
    ) : (
      <ChevronDown size={16} className="text-[#64A70B]" />
    );
  };

  const handleColumnFilterChange = (columnKey, value) => {
    setColumnFilters(prev => ({
      ...prev,
      [columnKey]: value
    }));
  };

  const handleOperatorChange = (columnKey, operator) => {
    setColumnOperators(prev => ({
      ...prev,
      [columnKey]: operator
    }));
  };

  return (
    <div className="space-y-4">
      {/* Global Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Buscar en toda la tabla..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#64A70B] focus:border-transparent"
        />
      </div>

      {/* Table Container con scroll horizontal y vertical */}
      <div className="overflow-auto max-h-[calc(100vh-350px)] border border-gray-700 rounded-lg">
        <table className="w-full min-w-max">
          <thead className="sticky top-0 bg-gray-900 z-10">
            {/* Column Headers */}
            <tr className="border-b border-gray-700">
              {columns.map((column) => (
                <th
                  key={column.key}
                  className="text-left py-3 px-4 cursor-pointer hover:bg-gray-800/50 transition-colors group whitespace-nowrap"
                  onClick={() => column.sortable !== false && requestSort(column.key)}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{column.label}</span>
                    {column.sortable !== false && getSortIcon(column.key)}
                  </div>
                </th>
              ))}
            </tr>
            
            {/* Column Filters */}
            <tr className="border-b border-gray-700 bg-gray-900">
              {columns.map((column) => (
                <th key={`filter-${column.key}`} className="py-2 px-4">
                  {column.filterable !== false && (
                    <div 
                      className="flex gap-1 min-w-[150px]" 
                      onClick={(e) => e.stopPropagation()}
                    >
                      <select
                        value={columnOperators[column.key] || "contains"}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleOperatorChange(column.key, e.target.value);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-gray-800 border border-gray-600 rounded px-1 py-1 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#64A70B] cursor-pointer"
                        style={{ width: "45px", flexShrink: 0 }}
                        title="Operador de filtro"
                      >
                        <option value="contains">⊃</option>
                        <option value="equals">=</option>
                        <option value="not_equals">≠</option>
                        <option value="greater">&gt;</option>
                        <option value="greater_equals">≥</option>
                        <option value="less">&lt;</option>
                        <option value="less_equals">≤</option>
                      </select>
                      <input
                        type="text"
                        placeholder={`Filtrar...`}
                        value={columnFilters[column.key] || ""}
                        onChange={(e) => handleColumnFilterChange(column.key, e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-[#64A70B]"
                      />
                    </div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-8 text-gray-400">
                  No se encontraron resultados
                </td>
              </tr>
            ) : (
              filteredData.map((row, index) => (
                <tr
                  key={row.id || index}
                  data-testid={`${rowTestId}-${index}`}
                  className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors cursor-pointer"
                  onClick={() => onRowClick && onRowClick(row)}
                >
                  {columns.map((column) => (
                    <td key={column.key} className="py-3 px-4 whitespace-nowrap">
                      {column.render ? column.render(row[column.key], row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Results Info */}
      <div className="text-sm text-gray-400 text-right">
        Mostrando {filteredData.length} de {data.length} resultados
      </div>
    </div>
  );
};

export default SortableTable;
