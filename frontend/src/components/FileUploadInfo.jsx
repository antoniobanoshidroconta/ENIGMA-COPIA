import React from 'react';
import { FileText } from 'lucide-react';

const FileUploadInfo = ({ expectedColumns }) => {
  return (
    <div className="mt-2 bg-blue-900/20 border border-blue-700/50 rounded-lg p-3">
      <p className="text-sm text-gray-300 mb-2 flex items-center gap-2">
        <FileText size={16} className="text-blue-400" />
        <span className="font-semibold">Columnas esperadas en el archivo CSV:</span>
      </p>
      <ul className="list-disc list-inside text-sm text-gray-400 ml-4 space-y-1">
        {expectedColumns.map((col, index) => (
          <li key={index}>
            <strong className="text-gray-300">{col.name}</strong>
            {col.description && <span className="text-gray-500"> - {col.description}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FileUploadInfo;
