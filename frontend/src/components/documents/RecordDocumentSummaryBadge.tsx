import { AlertCircle, CheckCircle2, Clock, MinusCircle } from 'lucide-react';
import type { OwnerDocumentSummary } from '@/lib/documents';

interface RecordDocumentSummaryBadgeProps {
  summary?: OwnerDocumentSummary | null;
}

export function RecordDocumentSummaryBadge({ summary }: RecordDocumentSummaryBadgeProps) {
  if (!summary) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-[#6B7280] border border-slate-200">
        <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Docs pending</span>
      </span>
    );
  }

  if (summary.expiredCount > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-[#B91C1C] border border-red-200">
        <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{summary.expiredCount} Expired</span>
      </span>
    );
  }

  if (summary.expiringCount > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-[#B45309] border border-amber-200">
        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{summary.expiringCount} Expiring</span>
      </span>
    );
  }

  if (summary.overallStatus === 'MISSING' || summary.overallStatus === 'MISSING_DATE') {
    const label =
      summary.totalMandatoryCount > 0
        ? `${summary.uploadedMandatoryCount}/${summary.totalMandatoryCount} Docs`
        : 'Docs pending';
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-[#6B7280] border border-slate-200">
        <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#15803D] border border-emerald-200">
      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
      <span>All valid</span>
    </span>
  );
}

export function getPageComplianceSummary(
  items: Array<{ documentSummary?: OwnerDocumentSummary | null }>,
): string {
  if (items.length === 0) return 'No records';
  const compliant = items.filter(
    (item) => item.documentSummary?.overallStatus === 'VALID',
  ).length;
  return `${compliant} of ${items.length} compliant`;
}
