import React, { useState, useMemo } from 'react';
import { Search, ChevronLeft, ChevronRight, ArrowUpDown, Database, Plus } from 'lucide-react';
import { TABLE_STYLES, getTableBadgeClass, type TableBadgeVariant } from '../../styles/tableStyles';
import {
  TablePrimaryText,
  TableSecondaryText,
  TableMonoText,
  TableBadge,
  type TableBadgeProps,
  type TableTextProps,
} from './TableTypography';

// Re-export table tokens and micro-components for single-import convenience
export {
  TABLE_STYLES,
  getTableBadgeClass,
  TablePrimaryText,
  TableSecondaryText,
  TableMonoText,
  TableBadge,
  type TableBadgeVariant,
  type TableBadgeProps,
  type TableTextProps,
};

export const DEFAULT_TABLE_PAGE_SIZE = 25;
export const TABLE_PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T, index: number) => React.ReactNode;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: string;
  type?: 'primary' | 'secondary' | 'mono';
}

export interface ServerPaginationConfig {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  onLimitChange?: (newLimit: number) => void;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  searchPlaceholder?: string;
  onAddClick?: () => void;
  addLabel?: string;
  actions?: (row: T) => React.ReactNode;
  filterSlot?: React.ReactNode;
  filterBar?: React.ReactNode;
  headerAction?: React.ReactNode;
  title?: string;
  subtitle?: string;
  showHeader?: boolean;
  selectable?: boolean;
  onSelectionChange?: (selectedRows: T[]) => void;
  serverPagination?: ServerPaginationConfig;
  className?: string;
  headerClassName?: string;
  rowBorder?: boolean;
}

export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  searchPlaceholder = 'Search records...',
  onAddClick,
  addLabel = 'Add Record',
  actions,
  filterSlot,
  filterBar,
  headerAction,
  title,
  subtitle,
  showHeader = true,
  selectable = false,
  onSelectionChange,
  serverPagination,
  className = '',
  headerClassName = '',
  rowBorder = false,
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_TABLE_PAGE_SIZE);
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());
  const tableScrollRef = React.useRef<HTMLDivElement>(null);

  // Filter Data
  const filteredData = useMemo(() => {
    if (serverPagination) return data;
    if (!searchTerm.trim()) return data;
    const term = searchTerm.toLowerCase();
    return data.filter((row) =>
      Object.values(row).some(
        (val) => val !== null && val !== undefined && String(val).toLowerCase().includes(term)
      )
    );
  }, [data, searchTerm, serverPagination]);

  // Sort Data
  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    return [...filteredData].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortKey, sortOrder]);

  // Paginate Data
  const totalPages = serverPagination
    ? serverPagination.totalPages || 1
    : Math.ceil(sortedData.length / pageSize) || 1;

  const paginatedData = useMemo(() => {
    if (serverPagination) return sortedData;
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize, serverPagination]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === paginatedData.length) {
      setSelectedIds(new Set());
      if (onSelectionChange) onSelectionChange([]);
    } else {
      const ids = new Set(paginatedData.map((d, i) => d.id || i));
      setSelectedIds(ids);
      if (onSelectionChange) onSelectionChange(paginatedData);
    }
  };

  const toggleSelectRow = (row: T, index: number) => {
    const id = row.id || index;
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
    if (onSelectionChange) {
      onSelectionChange(paginatedData.filter((d, i) => next.has(d.id || i)));
    }
  };

  const activePage = serverPagination ? serverPagination.page : currentPage;
  const activeLimit = serverPagination ? serverPagination.limit : pageSize;
  const totalCount = serverPagination ? serverPagination.total : sortedData.length;
  const effectiveTotalPages = Math.max(1, serverPagination ? serverPagination.totalPages || 1 : totalPages);
  const rangeStart = totalCount === 0 ? 0 : (activePage - 1) * activeLimit + 1;
  const rangeEnd = Math.min(totalCount, activePage * activeLimit);

  const handlePageChange = (newPage: number) => {
    const clamped = Math.max(1, Math.min(effectiveTotalPages, newPage));
    if (serverPagination) {
      serverPagination.onPageChange(clamped);
    } else {
      setCurrentPage(clamped);
    }
    tableScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pageNumbers = useMemo(() => {
    if (effectiveTotalPages <= 7) {
      return Array.from({ length: effectiveTotalPages }, (_, i) => i + 1);
    }
    const pages: (number | 'ellipsis-left' | 'ellipsis-right')[] = [1];
    const start = Math.max(2, activePage - 1);
    const end = Math.min(effectiveTotalPages - 1, activePage + 1);

    if (start > 2) pages.push('ellipsis-left');
    for (let p = start; p <= end; p++) {
      pages.push(p);
    }
    if (end < effectiveTotalPages - 1) pages.push('ellipsis-right');
    pages.push(effectiveTotalPages);
    return pages;
  }, [activePage, effectiveTotalPages]);

  return (
    <div className={`sticky top-0 z-10 flex flex-col max-h-[calc(100vh-7.25rem)] bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden ${className}`}>
      {/* Integrated Search & FilterBar Toolbar */}
      {filterBar && (
        <div className="shrink-0 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          {filterBar}
        </div>
      )}

      {/* Table Header Controls */}
      {showHeader && (
        <div className={`shrink-0 p-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 ${headerClassName}`}>
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                {title && <h2 className="font-slab text-base font-bold text-slate-900 dark:text-white tracking-tight">{title}</h2>}
              </div>
              {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
          </div>

          {/* Right Controls Bar: Filters, Search, Header Action, Add Button */}
          <div className="flex flex-wrap items-center gap-2">
            {filterSlot}

            {/* Search Input */}
            <div className="relative flex-1 sm:w-55 min-w-[180px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 hover:bg-white focus:bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all"
              />
            </div>

            {headerAction}

            {/* Add Action Button */}
            {onAddClick && (
              <button
                onClick={onAddClick}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-xs shadow-indigo-600/20 transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
              >
                <Plus size={14} />
                <span>{addLabel}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Table (Scrollable Inner Content) */}
      <div ref={tableScrollRef} className="relative flex-1 min-h-0 overflow-auto scroll-smooth">
        {loading && paginatedData.length > 0 && (
          <div className="sticky top-0 left-0 right-0 h-0.5 bg-indigo-100 dark:bg-indigo-950 overflow-hidden z-20">
            <div className="h-full w-1/3 bg-indigo-600 dark:bg-indigo-400 animate-pulse rounded-full" />
          </div>
        )}
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 z-10">
            <tr className="bg-[#1e293b] dark:bg-[#0f172a] border-b-2 border-slate-700/90 text-slate-200 dark:text-slate-200 uppercase tracking-wider text-[10px] font-bold font-slab shadow-2xs">
              {selectable && (
                <th className="p-3.5 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.size > 0 && selectedIds.size === paginatedData.length}
                    onChange={toggleSelectAll}
                    className="rounded-xs bg-slate-800 border-slate-600 accent-indigo-500 text-indigo-500 focus:ring-0 cursor-pointer"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={{ width: col.width }}
                  className={`text-[10px] px-4 py-3.5 font-bold tracking-wider ${col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {col.sortable ? (
                    <button
                      onClick={() => handleSort(col.key)}
                      className="inline-flex items-center gap-1.5 hover:text-white dark:hover:text-white transition-colors cursor-pointer group"
                    >
                      <span className="text-slate-200 group-hover:text-white">{col.header}</span>
                      <ArrowUpDown size={12} className="text-slate-400 group-hover:text-white transition-colors" />
                    </button>
                  ) : (
                    <span className="text-slate-200">{col.header}</span>
                  )}
                </th>
              ))}
              {actions && <th className="text-[10px] px-4 py-3.5 text-right font-bold text-slate-200">Actions</th>}
            </tr>
          </thead>

          <tbody>
            {loading && paginatedData.length === 0 ? (
              Array.from({ length: Math.min(activeLimit, 10) }).map((_, i) => (
                <tr key={i} className={`animate-pulse ${rowBorder ? 'border-b border-slate-200/70 dark:border-slate-800' : ''} ${i % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-slate-50/70 dark:bg-slate-800/30'}`}>
                  {selectable && <td className="p-4"><div className="w-4 h-4 bg-slate-200 dark:bg-slate-700 rounded mx-auto" /></td>}
                  {columns.map((c) => (
                    <td key={c.key} className="px-4 py-3.5">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700/70 rounded w-3/4" />
                    </td>
                  ))}
                  {actions && <td className="px-4 py-3.5 text-right"><div className="h-4 bg-slate-200 dark:bg-slate-700/70 rounded w-12 ml-auto" /></td>}
                </tr>
              ))
            ) : paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0) + (selectable ? 1 : 0)} className="p-12 text-center text-slate-400 dark:text-slate-500">
                  <Database size={32} className="mx-auto mb-2 opacity-40 text-indigo-400" />
                  <p className="font-medium">No records found</p>
                  {searchTerm && <p className="text-[11px] text-slate-400 dark:text-slate-600 mt-1">Try clearing your search query</p>}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, idx) => {
                const rowId = row.id || idx;
                const isSelected = selectedIds.has(rowId);
                const isEven = idx % 2 === 0;
                return (
                  <tr
                    key={rowId}
                    className={`${rowBorder ? 'border-b border-slate-200/90 dark:border-slate-800/80' : ''} transition-colors group ${isSelected
                      ? 'bg-indigo-50 dark:bg-indigo-950/40'
                      : isEven
                        ? 'bg-white dark:bg-slate-900 hover:bg-indigo-50/50 dark:hover:bg-slate-800/50'
                        : 'bg-slate-50/70 dark:bg-slate-800/25 hover:bg-indigo-50/50 dark:hover:bg-slate-800/50'
                      }`}
                  >
                    {selectable && (
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(row, idx)}
                          className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 accent-indigo-600 dark:accent-indigo-500 text-indigo-600 focus:ring-0 cursor-pointer"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`${TABLE_STYLES.cell} ${col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : 'text-left'}`}
                      >
                        {col.render ? (
                          col.render(row, idx)
                        ) : col.type === 'primary' ? (
                          <TablePrimaryText>{row[col.key] ?? '—'}</TablePrimaryText>
                        ) : col.type === 'secondary' ? (
                          <TableSecondaryText>{row[col.key] ?? '—'}</TableSecondaryText>
                        ) : col.type === 'mono' ? (
                          <TableMonoText>{row[col.key] ?? '—'}</TableMonoText>
                        ) : (
                          row[col.key] ?? '—'
                        )}
                      </td>
                    ))}
                    {actions && (
                      <td className="px-5 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {actions(row)}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="shrink-0 px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs bg-slate-50/95 dark:bg-slate-900/95">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] font-medium">Rows</span>
            <select
              value={activeLimit}
              onChange={(e) => {
                const newSize = Number(e.target.value);
                if (serverPagination) {
                  serverPagination.onLimitChange?.(newSize);
                } else {
                  setPageSize(newSize);
                  setCurrentPage(1);
                }
                tableScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-300 font-semibold text-[11px] shadow-2xs focus:outline-none focus:ring-1 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors cursor-pointer"
            >
              {TABLE_PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
          <span className="text-slate-500 dark:text-slate-400 text-[11px] font-medium">
            Showing <strong className="text-slate-800 dark:text-slate-200">{rangeStart.toLocaleString()}–{rangeEnd.toLocaleString()}</strong> of{' '}
            <strong className="text-slate-800 dark:text-slate-200">{totalCount.toLocaleString()}</strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap justify-center">
          <button
            type="button"
            onClick={() => handlePageChange(activePage - 1)}
            disabled={activePage <= 1}
            className="h-7 px-2 flex items-center justify-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 disabled:opacity-35 disabled:cursor-not-allowed shadow-2xs transition-colors cursor-pointer text-[11px] font-medium"
            title="Previous page"
          >
            <ChevronLeft size={13} />
            <span className="hidden md:inline">Prev</span>
          </button>

          {pageNumbers.map((item) =>
            typeof item === 'number' ? (
              <button
                key={item}
                type="button"
                onClick={() => handlePageChange(item)}
                className={`min-w-[28px] h-7 px-2 flex items-center justify-center rounded-md border text-[11px] font-semibold transition-all cursor-pointer ${
                  item === activePage
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {item.toLocaleString()}
              </button>
            ) : (
              <span key={item} className="px-1 text-slate-400 dark:text-slate-500 text-[11px] select-none">
                ...
              </span>
            )
          )}

          <button
            type="button"
            onClick={() => handlePageChange(activePage + 1)}
            disabled={activePage >= effectiveTotalPages}
            className="h-7 px-2 flex items-center justify-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 disabled:opacity-35 disabled:cursor-not-allowed shadow-2xs transition-colors cursor-pointer text-[11px] font-medium"
            title="Next page"
          >
            <span className="hidden md:inline">Next</span>
            <ChevronRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default DataTable;
