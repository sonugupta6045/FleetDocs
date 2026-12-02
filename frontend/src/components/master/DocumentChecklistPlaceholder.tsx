import { FileText, Upload } from 'lucide-react';

interface DocumentChecklistPlaceholderProps {
  checklist: { title: string; subtitle: string }[];
}

export function DocumentChecklistPlaceholder({ checklist }: DocumentChecklistPlaceholderProps) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-[8px] border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold text-slate-900">Document Health</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-[#6B7280]">
              Missing
            </span>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            0 of {checklist.length} uploaded • Document uploads will be enabled in Phase 3.
          </p>
        </div>
        <div className="w-full sm:w-48">
          <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
            <span>Compliance</span>
            <span>0%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full w-0 bg-[#15803D]" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {checklist.map((item) => (
          <div
            key={item.title}
            className="bg-white rounded-[8px] border border-dashed border-slate-300 p-4 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-[8px] bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-500">{item.subtitle}</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-[#6B7280] shrink-0">
                  Missing
                </span>
              </div>
              <div className="mt-4 rounded-[8px] bg-[#F7F8FA] p-3 text-sm text-slate-600">
                No document uploaded yet.
              </div>
            </div>

            <button
              type="button"
              disabled
              title="Document uploads available in Phase 3"
              className="w-full min-h-[44px] px-3 rounded-[8px] bg-slate-100 text-slate-500 font-medium text-sm flex items-center justify-center gap-2 cursor-not-allowed"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Upload Document (Phase 3)</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
