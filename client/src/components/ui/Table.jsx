import React from 'react';

/**
 * Reusable Structured Table System for PlateGuard AI
 * Includes Table, TableHeader, TableHead, TableBody, TableRow, TableCell, and TableEmpty components.
 */

export const Table = ({ children, className = '', containerClassName = '' }) => {
  return (
    <div className={`w-full overflow-x-auto rounded-xl border border-white/10 bg-[#0D1D36]/80 ${containerClassName}`}>
      <table className={`w-full text-left text-xs border-collapse ${className}`}>
        {children}
      </table>
    </div>
  );
};

export const TableHeader = ({ children, className = '' }) => {
  return (
    <thead className={`bg-[#07152B]/80 border-b border-white/10 uppercase font-semibold text-[10px] tracking-wider text-[#94A3B8] ${className}`}>
      {children}
    </thead>
  );
};

export const TableHead = ({ children, className = '', ...props }) => {
  return (
    <th className={`px-4 py-3.5 whitespace-nowrap ${className}`} {...props}>
      {children}
    </th>
  );
};

export const TableBody = ({ children, className = '' }) => {
  return (
    <tbody className={`divide-y divide-white/5 ${className}`}>
      {children}
    </tbody>
  );
};

export const TableRow = ({ children, className = '', hover = true, onClick, ...props }) => {
  return (
    <tr
      onClick={onClick}
      className={`transition-colors duration-150 ${
        hover ? 'hover:bg-white/[0.04]' : ''
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
      {...props}
    >
      {children}
    </tr>
  );
};

export const TableCell = ({ children, className = '', ...props }) => {
  return (
    <td className={`px-4 py-3 text-sm text-[#F8FAFC] whitespace-nowrap ${className}`} {...props}>
      {children}
    </td>
  );
};

export const TableEmpty = ({ message = 'No data available in table', colSpan = 1 }) => {
  return (
    <tr>
      <td colSpan={colSpan} className="text-center py-8 text-xs text-[#94A3B8]">
        {message}
      </td>
    </tr>
  );
};

export default Table;
