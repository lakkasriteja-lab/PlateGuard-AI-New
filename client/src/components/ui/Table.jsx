import React from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';

export const Table = ({ children, className = '', containerClassName = '' }) => (
  <div className={`w-full overflow-x-auto rounded-lg border border-[#E2E6EC] bg-white ${containerClassName}`}>
    <table className={`w-full text-left text-sm border-collapse ${className}`}>{children}</table>
  </div>
);

export const TableHeader = ({ children, className = '' }) => (
  <thead className={`bg-[#F8FAFC] border-b border-[#E2E6EC] text-[11px] font-semibold uppercase tracking-wider text-[#475569] ${className}`}>
    {children}
  </thead>
);

export const TableHead = ({ children, className = '', sortable = false, sortDirection = null, onSort, ...props }) => (
  <th className={`px-4 py-2.5 whitespace-nowrap select-none ${className}`} {...props}>
    {sortable ? (
      <button
        type="button"
        onClick={onSort}
        className="inline-flex items-center gap-1 hover:text-[#0F172A] focus-visible:outline-none focus-visible:underline cursor-pointer uppercase"
      >
        <span>{children}</span>
        {sortDirection === 'asc' ? (
          <ArrowUp className="w-3 h-3 text-[#0F766E]" />
        ) : sortDirection === 'desc' ? (
          <ArrowDown className="w-3 h-3 text-[#0F766E]" />
        ) : (
          <ArrowUpDown className="w-3 h-3 text-[#94A3B8]" />
        )}
      </button>
    ) : (
      children
    )}
  </th>
);

export const TableBody = ({ children, className = '' }) => (
  <tbody className={`divide-y divide-[#E2E6EC] ${className}`}>{children}</tbody>
);

export const TableRow = ({ children, className = '', hover = true, onClick, ...props }) => (
  <tr
    onClick={onClick}
    className={`transition-colors duration-100 ${hover ? 'hover:bg-[#F8FAFC]' : ''} ${
      onClick ? 'cursor-pointer' : ''
    } ${className}`}
    {...props}
  >
    {children}
  </tr>
);

export const TableCell = ({ children, className = '', ...props }) => (
  <td className={`px-4 py-3 text-sm text-[#0F172A] whitespace-nowrap ${className}`} {...props}>
    {children}
  </td>
);

export const TableEmpty = ({ message = 'No records available.', colSpan = 1 }) => (
  <tr>
    <td colSpan={colSpan} className="text-center py-10 text-sm text-[#64748B]">
      {message}
    </td>
  </tr>
);

export const PaginationBar = ({ page, pageSize, totalItems, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 border-t border-[#E2E6EC] bg-[#F8FAFC] text-xs text-[#475569]">
      <span className="font-mono-num">
        Showing {start}–{end} of {totalItems}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>
        <span className="px-2 font-mono-num">
          Page {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default Table;
