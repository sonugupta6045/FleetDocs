import { CheckCircle2, MinusCircle, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  isActive: boolean;
  deletedAt?: string | null;
  inactiveLabel?: string;
}

export function StatusBadge({ isActive, deletedAt, inactiveLabel = 'Inactive' }: StatusBadgeProps) {
  if (deletedAt) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-[#B91C1C] border border-red-200">
        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Deleted</span>
      </span>
    );
  }

  if (isActive) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#15803D] border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Active</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-[#6B7280] border border-slate-200">
      <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{inactiveLabel}</span>
    </span>
  );
}

export function CompliancePlaceholderBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-[#6B7280] border border-slate-200">
      <span className={cn('w-2 h-2 rounded-full bg-[#6B7280]')} aria-hidden="true" />
      <span>Docs pending</span>
    </span>
  );
}
