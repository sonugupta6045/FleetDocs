import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  Mail,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PaginationBar } from '@/components/master/PaginationBar';
import { EmptyState } from '@/components/system/EmptyState';
import { TableSkeleton } from '@/components/system/Skeletons';
import {
  getLastSchedulerRun,
  listAlerts,
  triggerSchedulerRun,
  type AlertDto,
} from '@/lib/alerts';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';

function formatIstDateTime(iso?: string | null): string {
  if (!iso) return 'Never';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

function AlertStatusBadge({ status }: { status: AlertDto['status'] }) {
  switch (status) {
    case 'SENT':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#15803D] border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Sent</span>
        </span>
      );
    case 'FAILED':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-[#B91C1C] border border-red-200">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>Failed</span>
        </span>
      );
    case 'CANCELLED':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-[#6B7280] border border-slate-200">
          <XCircle className="w-3.5 h-3.5" />
          <span>Cancelled</span>
        </span>
      );
    case 'PENDING':
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-[#B45309] border border-amber-200">
          <Clock className="w-3.5 h-3.5" />
          <span>Pending</span>
        </span>
      );
  }
}

export function AlertsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'upcoming' | 'history'>('upcoming');
  const [section, setSection] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const lastRunQuery = useQuery({
    queryKey: ['scheduler-last-run'],
    queryFn: () => getLastSchedulerRun(),
  });

  const alertsQuery = useQuery({
    queryKey: ['alerts', { tab, section, status, from, to, search, page, size }],
    queryFn: () => listAlerts({ tab, section, status, from, to, search, page, size }),
  });

  const runNowMutation = useMutation({
    mutationFn: () => triggerSchedulerRun(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['scheduler-last-run'] });
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const lastRun = lastRunQuery.data;
  const lastRunTimeMs = lastRun?.startedAt ? new Date(lastRun.startedAt).getTime() : 0;
  const isStale = !lastRun || Date.now() - lastRunTimeMs > 2 * 60 * 60 * 1000 || lastRun.status === 'FAILED';

  const items = alertsQuery.data?.items ?? [];
  const totalElements = alertsQuery.data?.totalElements ?? 0;
  const totalPages = alertsQuery.data?.totalPages ?? 0;

  return (
    <div className="space-y-6">
      {/* Scheduler Last-Run Banner */}
      <div
        className={cn(
          'rounded-[8px] border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3',
          isStale
            ? 'bg-red-50 border-red-200 text-[#B91C1C]'
            : 'bg-emerald-50 border-emerald-200 text-[#15803D]',
        )}
      >
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'w-3 h-3 rounded-full shrink-0',
              isStale ? 'bg-[#B91C1C]' : 'bg-[#15803D]',
            )}
          />
          <div>
            <p className="text-sm font-bold">
              {isStale ? 'Scheduler Attention Needed' : 'Automated Compliance Scheduler Healthy'}
            </p>
            <p className="text-xs mt-0.5">
              Last run: <strong>{formatIstDateTime(lastRun?.startedAt)}</strong> IST
              {lastRun ? ` • Status: ${lastRun.status} • Alerts created: ${lastRun.alertsCreated}` : ''}
            </p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => runNowMutation.mutate()}
            disabled={runNowMutation.isPending}
            className="min-h-[40px] px-3.5 rounded-[8px] bg-white border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className={cn('w-4 h-4', runNowMutation.isPending && 'animate-spin')} />
            <span>{runNowMutation.isPending ? 'Running...' : 'Run Scheduler Now'}</span>
          </button>
        )}
      </div>

      {/* Header */}
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900">Alerts &amp; Reminders</h1>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#1F4E79]">
            {totalElements} Alerts
          </span>
        </div>
        <p className="text-base text-slate-600 mt-1">
          Track scheduled and dispatched compliance reminders across vehicles, drivers, and companies.
        </p>
      </div>

      {/* Tabs & Filters */}
      <div className="bg-white rounded-[8px] border border-slate-200 p-4 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3" role="tablist">
          {(['upcoming', 'history'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => {
                setTab(t);
                setStatus('ALL');
                setPage(0);
              }}
              className={cn(
                'min-h-[40px] px-4 rounded-[8px] text-sm font-semibold transition-colors',
                tab === t
                  ? 'bg-[#1F4E79] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
              )}
            >
              {t === 'upcoming' ? 'Upcoming' : 'History'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search record or document..."
              aria-label="Search alerts"
              className="w-full min-h-[44px] pl-9 pr-3 rounded-[8px] border border-slate-200 bg-[#F7F8FA] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <select
            aria-label="Filter by section"
            value={section}
            onChange={(e) => {
              setSection(e.target.value);
              setPage(0);
            }}
            className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-white text-sm text-slate-900"
          >
            <option value="ALL">All Sections</option>
            <option value="VEHICLE">Vehicles</option>
            <option value="DRIVER">Drivers</option>
            <option value="COMPANY">Companies</option>
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
            className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-white text-sm text-slate-900"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="SENT">Sent</option>
            <option value="FAILED">Failed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-2">
            <input
              type="date"
              aria-label="From date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(0);
              }}
              className="w-full min-h-[44px] px-2 rounded-[8px] border border-slate-200 text-xs text-slate-900"
            />
            <input
              type="date"
              aria-label="To date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(0);
              }}
              className="w-full min-h-[44px] px-2 rounded-[8px] border border-slate-200 text-xs text-slate-900"
            />
          </div>
        </div>
      </div>

      {/* Table & Mobile Cards */}
      <div className="bg-white rounded-[8px] border border-slate-200 overflow-hidden">
        {alertsQuery.isLoading ? (
          <TableSkeleton />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No compliance alerts"
            description={`No ${tab} alerts match your current filters. Automated reminders appear here as documents approach expiry.`}
          />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Record</th>
                    <th className="py-3.5 px-4">Document</th>
                    <th className="py-3.5 px-4">Alert type</th>
                    <th className="py-3.5 px-4">Channel</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Recipient</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {items.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                        {formatIstDateTime(a.sentAt ?? a.scheduledFor)}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {a.recordLabel}
                        <span className="block text-xs font-normal text-slate-500">{a.section}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <Link
                          to={`/documents/${a.documentId}`}
                          className="font-medium text-[#1F4E79] hover:underline"
                        >
                          {a.documentName}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-xs font-semibold text-slate-800">
                          {a.triggerType}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 text-slate-700">
                          {a.channel === 'EMAIL' ? (
                            <Mail className="w-4 h-4" />
                          ) : (
                            <Bell className="w-4 h-4" />
                          )}
                          <span>{a.channel}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <AlertStatusBadge status={a.status} />
                        {a.errorMessage && (
                          <p className="text-xs text-[#B91C1C] mt-1 max-w-xs truncate">
                            {a.errorMessage}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        <div className="font-medium text-slate-900">{a.recipientName}</div>
                        <div className="text-xs text-slate-500">{a.recipientEmail}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-200">
              {items.map((a) => (
                <div key={a.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">{a.recordLabel}</p>
                      <Link
                        to={`/documents/${a.documentId}`}
                        className="text-sm font-medium text-[#1F4E79] hover:underline"
                      >
                        {a.documentName}
                      </Link>
                    </div>
                    <AlertStatusBadge status={a.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">{a.triggerType}</span>
                    <span>{a.channel}</span>
                    <span>• {formatIstDateTime(a.sentAt ?? a.scheduledFor)}</span>
                  </div>
                  <p className="text-xs text-slate-500">Recipient: {a.recipientName}</p>
                </div>
              ))}
            </div>

            <PaginationBar
              page={page}
              size={size}
              totalElements={totalElements}
              totalPages={totalPages}
              itemLabel="alerts"
              onPageChange={setPage}
              onSizeChange={(nextSize) => {
                setSize(nextSize);
                setPage(0);
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
