import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PaginationBarProps {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  itemLabel: string;
  onPageChange: (nextPage: number) => void;
  onSizeChange: (nextSize: number) => void;
}

export function PaginationBar({
  page,
  size,
  totalElements,
  totalPages,
  itemLabel,
  onPageChange,
  onSizeChange,
}: PaginationBarProps) {
  if (totalElements === 0) {
    return null;
  }

  const start = page * size + 1;
  const end = Math.min((page + 1) * size, totalElements);
  const pages = Array.from({ length: Math.max(totalPages, 1) }, (_, idx) => idx);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-white rounded-b-[8px]">
      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
        <span>
          Showing <strong className="font-semibold text-slate-900">{start}–{end}</strong> of{' '}
          <strong className="font-semibold text-slate-900">{totalElements}</strong> {itemLabel}
        </span>
        <label className="inline-flex items-center gap-2">
          <span>Rows:</span>
          <select
            aria-label="Rows per page"
            value={size}
            onChange={(e) => onSizeChange(Number(e.target.value))}
            className="min-h-[44px] px-2.5 rounded-[8px] border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </label>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 0}
          aria-label="Previous page"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn(
              'min-w-[44px] min-h-[44px] px-3 rounded-[8px] text-sm font-medium transition-colors',
              p === page
                ? 'bg-[#1F4E79] text-white font-semibold'
                : 'text-slate-700 hover:bg-slate-100',
            )}
          >
            {p + 1}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page + 1 >= totalPages}
          aria-label="Next page"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
