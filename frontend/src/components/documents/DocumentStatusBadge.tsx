import { AlertCircle, CheckCircle2, Clock, MinusCircle } from 'lucide-react';
import type { DocumentStatus } from '@/lib/documents';

interface DocumentStatusBadgeProps {
  status: DocumentStatus;
  daysLeft?: number | null;
}

export function DocumentStatusBadge({ status, daysLeft }: DocumentStatusBadgeProps) {
  switch (status) {
    case 'VALID':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#15803D] border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Valid</span>
        </span>
      );
    case 'EXPIRING':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-[#B45309] border border-amber-200">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {typeof daysLeft === 'number'
              ? daysLeft === 0
                ? 'Due today'
                : `Expires in ${daysLeft}d`
              : 'Expiring'}
          </span>
        </span>
      );
    case 'EXPIRED':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-[#B91C1C] border border-red-200">
          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {typeof daysLeft === 'number' && daysLeft < 0
              ? `Expired ${Math.abs(daysLeft)}d ago`
              : 'Expired'}
          </span>
        </span>
      );
    case 'MISSING_DATE':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-[#B45309] border border-amber-200">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Missing Date</span>
        </span>
      );
    case 'MISSING':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-[#6B7280] border border-slate-200">
          <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Missing</span>
        </span>
      );
  }
}
