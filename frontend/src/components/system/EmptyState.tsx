import type { LucideIcon } from 'lucide-react';
import { Plus } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="p-10 text-center space-y-4">
      <div className="w-16 h-16 rounded-[12px] bg-blue-50 text-[#1F4E79] flex items-center justify-center mx-auto">
        <Icon className="w-8 h-8" aria-hidden="true" />
      </div>
      <div className="space-y-1 max-w-md mx-auto">
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <p className="text-base text-slate-600">{description}</p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="min-h-[44px] px-5 rounded-[8px] bg-[#1F4E79] text-white font-semibold hover:bg-[#184066] inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
