import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  batchSize?: number;
  disabled?: boolean;
  activeClassName?: string;
  className?: string;
}

/**
 * Renders numbered page boxes in fixed batches (default 1–10) with
 * single-page Prev/Next controls and batch-jump arrow buttons.
 */
export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  batchSize = 10,
  disabled = false,
  activeClassName = 'bg-indigo-600 text-white border-indigo-600 shadow-xs',
  className = '',
}) => {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.max(1, Math.min(safeTotalPages, currentPage));

  const { batchStart, batchEnd, pages } = useMemo(() => {
    const batchIndex = Math.floor((safePage - 1) / batchSize);
    const start = batchIndex * batchSize + 1;
    const end = Math.min(safeTotalPages, start + batchSize - 1);
    const list = Array.from({ length: end - start + 1 }, (_, i) => start + i);
    return { batchStart: start, batchEnd: end, pages: list };
  }, [safePage, safeTotalPages, batchSize]);

  const hasPrevBatch = batchStart > 1;
  const hasNextBatch = batchEnd < safeTotalPages;
  const showBatchArrows = safeTotalPages > batchSize;

  const goTo = (page: number) => {
    if (disabled) return;
    const clamped = Math.max(1, Math.min(safeTotalPages, page));
    if (clamped !== safePage) {
      onPageChange(clamped);
    }
  };

  const navBtnClass =
  'h-7 px-2 flex items-center justify-center gap-1 rounded-[6px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:opacity-35 disabled:cursor-not-allowed shadow-2xs transition-colors cursor-pointer text-[11px] font-medium';

  return (
    <div className={`flex items-center gap-1 flex-wrap justify-center ${className}`}>
      <button
        type="button"
        onClick={() => goTo(safePage - 1)}
        disabled={disabled || safePage <= 1}
        className={navBtnClass}
        title="Previous page"
      >
        <ChevronLeft size={13} />
        <span className="hidden md:inline">Prev</span>
      </button>

      {showBatchArrows && (
        <button
          type="button"
          onClick={() => goTo(Math.max(1, batchStart - batchSize))}
          disabled={disabled || !hasPrevBatch}
          className={navBtnClass}
          title={
            hasPrevBatch
              ? `Previous batch (${Math.max(1, batchStart - batchSize)}–${batchStart - 1})`
              : 'No previous batch'
          }
          aria-label="Previous page batch"
        >
          <ChevronsLeft size={13} />
        </button>
      )}

      {pages.map((pageNum) => (
        <button
          key={pageNum}
          type="button"
          onClick={() => goTo(pageNum)}
          disabled={disabled}
          className={`min-w-[28px] h-7 px-2 flex items-center justify-center rounded-[6px] border text-[11px] font-semibold transition-all cursor-pointer disabled:cursor-not-allowed ${
            pageNum === safePage
              ? activeClassName
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          {pageNum.toLocaleString()}
        </button>
      ))}

      {showBatchArrows && (
        <button
          type="button"
          onClick={() => goTo(batchEnd + 1)}
          disabled={disabled || !hasNextBatch}
          className={navBtnClass}
          title={
            hasNextBatch
              ? `Next batch (${batchEnd + 1}–${Math.min(safeTotalPages, batchEnd + batchSize)})`
              : 'No next batch'
          }
          aria-label="Next page batch"
        >
          <ChevronsRight size={13} />
        </button>
      )}

      <button
        type="button"
        onClick={() => goTo(safePage + 1)}
        disabled={disabled || safePage >= safeTotalPages}
        className={navBtnClass}
        title="Next page"
      >
        <span className="hidden md:inline">Next</span>
        <ChevronRight size={13} />
      </button>
    </div>
  );
};

export default Pagination;
