import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, X } from 'lucide-react';
import { PaginationBar } from '@/components/master/PaginationBar';
import { listAuditLogs, type AuditLogDto } from '@/lib/settings';

function formatIstDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(new Date(iso));
}

function prettyJson(raw: string | null): string {
  if (!raw) return '—';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function AuditLogSettingsPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [action, setAction] = useState('ALL');
  const [entityType, setEntityType] = useState('ALL');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [selected, setSelected] = useState<AuditLogDto | null>(null);

  const auditQuery = useQuery({
    queryKey: ['audit-logs', { from, to, action, entityType, page, size }],
    queryFn: () => listAuditLogs({ from, to, action, entityType, page, size }),
  });

  const items = auditQuery.data?.items ?? [];
  const totalElements = auditQuery.data?.totalElements ?? 0;
  const totalPages = auditQuery.data?.totalPages ?? 0;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-[8px] border border-slate-200 p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Audit Log</h2>
          <p className="text-sm text-slate-600">
            Immutable trail of record, document, renewal, and settings changes.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            aria-label="Filter by action"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(0);
            }}
            className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-white text-sm"
          >
            <option value="ALL">All Actions</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
            <option value="RESTORE">RESTORE</option>
            <option value="RENEW">RENEW</option>
            <option value="INVITE">INVITE</option>
          </select>

          <select
            aria-label="Filter by entity"
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(0);
            }}
            className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-white text-sm"
          >
            <option value="ALL">All Entities</option>
            <option value="VEHICLE">VEHICLE</option>
            <option value="DRIVER">DRIVER</option>
            <option value="COMPANY">COMPANY</option>
            <option value="DOCUMENT">DOCUMENT</option>
            <option value="DOCUMENT_TYPE">DOCUMENT_TYPE</option>
            <option value="ALERT_SCHEDULE">ALERT_SCHEDULE</option>
            <option value="APP_USER">APP_USER</option>
          </select>

          <input
            type="date"
            aria-label="From date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(0);
            }}
            className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 text-sm"
          />
          <input
            type="date"
            aria-label="To date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(0);
            }}
            className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-[8px] border border-slate-200 overflow-hidden">
        {auditQuery.isLoading ? (
          <div className="p-8 text-center text-slate-500">Loading audit log...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No audit entries found.</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                    <th className="py-3 px-4">Timestamp (IST)</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Entity</th>
                    <th className="py-3 px-4 text-right">Changes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {items.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                        {formatIstDateTime(a.createdAt)}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{a.actorName}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-xs font-semibold text-slate-800">
                          {a.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{a.entityType}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelected(a)}
                          className="min-h-[36px] px-3 rounded-[8px] text-xs font-semibold text-[#1F4E79] hover:bg-blue-50 inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View changes</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationBar
              page={page}
              size={size}
              totalElements={totalElements}
              totalPages={totalPages}
              itemLabel="entries"
              onPageChange={setPage}
              onSizeChange={(s) => {
                setSize(s);
                setPage(0);
              }}
            />
          </>
        )}
      </div>

      {/* View Changes Side Panel */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="audit-diff-title"
        >
          <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 id="audit-diff-title" className="text-lg font-bold text-slate-900">
                  Audit Diff — {selected.action} {selected.entityType}
                </h3>
                <p className="text-xs text-slate-500">
                  {selected.actorName} • {formatIstDateTime(selected.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close panel"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[8px] text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#B91C1C] mb-1.5">
                  Before (Previous State)
                </h4>
                <pre className="p-3 rounded-[8px] bg-red-50/50 border border-red-200 text-xs font-mono text-slate-800 overflow-x-auto">
                  {prettyJson(selected.beforeJson)}
                </pre>
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#15803D] mb-1.5">
                  After (New State)
                </h4>
                <pre className="p-3 rounded-[8px] bg-emerald-50/50 border border-emerald-200 text-xs font-mono text-slate-800 overflow-x-auto">
                  {prettyJson(selected.afterJson)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
