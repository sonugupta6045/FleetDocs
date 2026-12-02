import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  IdCard,
  MinusCircle,
  RefreshCw,
  Truck,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DocumentStatusBadge } from '@/components/documents/DocumentStatusBadge';
import { DashboardSkeleton } from '@/components/system/Skeletons';
import { getDashboard, getRecentActivity, type AttentionItem } from '@/lib/dashboard';
import { formatIstDate } from '@/lib/format';
import { cn } from '@/lib/utils';

type StatusFilter = 'ALL' | 'EXPIRED' | 'EXPIRING' | 'MISSING';

function ownerDetailPath(item: AttentionItem): string {
  if (item.section === 'VEHICLE') return `/vehicles/${item.ownerId}`;
  if (item.section === 'DRIVER') return `/drivers/${item.ownerId}`;
  return `/companies/${item.ownerId}`;
}

function SectionIcon({ section }: { section: AttentionItem['section'] }) {
  if (section === 'VEHICLE') return <Truck className="w-5 h-5" />;
  if (section === 'DRIVER') return <IdCard className="w-5 h-5" />;
  return <Building2 className="w-5 h-5" />;
}

export function DashboardPage() {
  const [sectionFilter, setSectionFilter] = useState<'ALL' | 'VEHICLE' | 'DRIVER' | 'COMPANY'>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', sectionFilter],
    queryFn: () => getDashboard(sectionFilter),
  });

  const activityQuery = useQuery({
    queryKey: ['activity'],
    queryFn: () => getRecentActivity(),
  });

  const data = dashboardQuery.data;
  const attentionItems = (data?.needsAttention ?? []).filter((item) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'MISSING') {
      return item.status === 'MISSING' || item.status === 'MISSING_DATE';
    }
    return item.status === statusFilter;
  });

  const toggleStatusCard = (target: StatusFilter) => {
    setStatusFilter((prev) => (prev === target ? 'ALL' : target));
  };

  if (dashboardQuery.isLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* 4 Clickable Summary Cards: 2x2 on mobile, 4-col on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => toggleStatusCard('EXPIRED')}
          aria-pressed={statusFilter === 'EXPIRED'}
          className={cn(
            'text-left bg-white rounded-[8px] border p-4 transition-all min-h-[108px]',
            statusFilter === 'EXPIRED'
              ? 'border-[#B91C1C] ring-2 ring-red-200'
              : 'border-slate-200 hover:border-slate-300',
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-sm font-medium text-slate-600">Expired</span>
            <span className="w-8 h-8 rounded-[8px] bg-red-50 text-[#B91C1C] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#B91C1C] mt-2">
            {data?.expiredCount ?? 0} <span className="text-sm font-medium">Docs</span>
          </p>
          <p className="text-xs text-[#B91C1C] mt-1 font-medium">Action required</p>
        </button>

        <button
          type="button"
          onClick={() => toggleStatusCard('EXPIRING')}
          aria-pressed={statusFilter === 'EXPIRING'}
          className={cn(
            'text-left bg-white rounded-[8px] border p-4 transition-all min-h-[108px]',
            statusFilter === 'EXPIRING'
              ? 'border-[#B45309] ring-2 ring-amber-200'
              : 'border-slate-200 hover:border-slate-300',
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-sm font-medium text-slate-600">Expiring in 30 days</span>
            <span className="w-8 h-8 rounded-[8px] bg-amber-50 text-[#B45309] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#B45309] mt-2">
            {data?.expiringCount ?? 0} <span className="text-sm font-medium">Docs</span>
          </p>
          <p className="text-xs text-slate-600 mt-1">Renew within 30d</p>
        </button>

        <button
          type="button"
          onClick={() => toggleStatusCard('MISSING')}
          aria-pressed={statusFilter === 'MISSING'}
          className={cn(
            'text-left bg-white rounded-[8px] border p-4 transition-all min-h-[108px]',
            statusFilter === 'MISSING'
              ? 'border-slate-500 ring-2 ring-slate-200'
              : 'border-slate-200 hover:border-slate-300',
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-sm font-medium text-slate-600">Missing documents</span>
            <span className="w-8 h-8 rounded-[8px] bg-slate-100 text-[#6B7280] flex items-center justify-center shrink-0">
              <MinusCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {data?.missingCount ?? 0} <span className="text-sm font-medium">Docs</span>
          </p>
          <p className="text-xs text-slate-600 mt-1">Pending upload</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          aria-pressed={statusFilter === 'ALL'}
          className={cn(
            'text-left bg-white rounded-[8px] border p-4 transition-all min-h-[108px]',
            statusFilter === 'ALL'
              ? 'border-[#15803D] ring-2 ring-emerald-200'
              : 'border-slate-200 hover:border-slate-300',
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-sm font-medium text-slate-600">Valid</span>
            <span className="w-8 h-8 rounded-[8px] bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#15803D] mt-2">
            {data?.validCount ?? 0} <span className="text-sm font-medium">Compliant</span>
          </p>
          <p className="text-xs text-[#15803D] mt-1 font-medium">Show all attention</p>
        </button>
      </div>

      {/* Main Content + Right Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Needs Attention List */}
        <div className="lg:col-span-2 bg-white rounded-[8px] border border-slate-200 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900">Needs attention</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-[#B91C1C]">
                  {attentionItems.length} items
                </span>
              </div>
              <span className="text-xs text-slate-500">Sorted by days remaining (urgent first)</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'VEHICLE', 'DRIVER', 'COMPANY'] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSectionFilter(sec)}
                  className={cn(
                    'min-h-[36px] px-3 rounded-full text-sm font-medium transition-colors',
                    sectionFilter === sec
                      ? 'bg-[#1F4E79] text-white font-semibold'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                  )}
                >
                  {sec === 'ALL'
                    ? 'All'
                    : sec.charAt(0) + sec.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {dashboardQuery.isLoading ? (
            <div className="p-8 text-center text-slate-600">Loading compliance dashboard...</div>
          ) : attentionItems.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-lg font-semibold text-[#15803D]">All caught up</p>
              <p className="text-base text-slate-600">
                No expired, expiring, or missing documents match the current filter.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {attentionItems.map((item) => (
                <div
                  key={`${item.ownerId}-${item.documentTypeId}`}
                  className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-[8px] bg-slate-100 text-[#1F4E79] flex items-center justify-center shrink-0 mt-0.5">
                      <SectionIcon section={item.section} />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={ownerDetailPath(item)}
                          className="text-base font-bold text-slate-900 hover:text-[#1F4E79] hover:underline"
                        >
                          {item.ownerLabel}
                        </Link>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-xs text-slate-600">
                          {item.ownerSubLabel}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-800 mt-0.5">
                        {item.documentTypeName}
                      </p>
                      {item.expiryDate && (
                        <p className="text-xs text-slate-600 mt-0.5">
                          Expiry: {formatIstDate(item.expiryDate)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <DocumentStatusBadge status={item.status} daysLeft={item.daysLeft} />
                    {item.documentId ? (
                      <>
                        <Link
                          to={`/documents/${item.documentId}`}
                          className="min-h-[40px] px-3 rounded-[8px] border border-slate-200 bg-white text-slate-700 text-sm font-medium inline-flex items-center hover:bg-slate-50"
                        >
                          View
                        </Link>
                        {(item.status === 'EXPIRED' || item.status === 'EXPIRING') && (
                          <Link
                            to={`/documents/${item.documentId}/renew`}
                            className="min-h-[40px] px-3 rounded-[8px] bg-[#1F4E79] text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#184066]"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Renew</span>
                          </Link>
                        )}
                      </>
                    ) : (
                      <Link
                        to={ownerDetailPath(item)}
                        className="min-h-[40px] px-3 rounded-[8px] bg-[#0F766E] text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-teal-800"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload</span>
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Rail: Quick Actions + Recent Activity */}
        <div className="space-y-6">
          <div className="bg-white rounded-[8px] border border-slate-200 p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900">Quick actions</h2>
            <div className="grid grid-cols-1 gap-2">
              <Link
                to="/vehicles"
                className="min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#184066]"
              >
                <Truck className="w-4 h-4" />
                <span>Manage Vehicles</span>
              </Link>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/drivers"
                  className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-slate-50 text-slate-800 font-medium text-sm flex items-center justify-center gap-1.5 hover:bg-slate-100"
                >
                  <IdCard className="w-4 h-4" />
                  <span>Drivers</span>
                </Link>
                <Link
                  to="/companies"
                  className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-slate-50 text-slate-800 font-medium text-sm flex items-center justify-center gap-1.5 hover:bg-slate-100"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Companies</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[8px] border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Recent activity</h2>
            {activityQuery.isLoading ? (
              <p className="text-sm text-slate-500">Loading activity...</p>
            ) : (activityQuery.data ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No recent activity recorded yet.</p>
            ) : (
              <ul className="space-y-3">
                {(activityQuery.data ?? []).slice(0, 8).map((act) => (
                  <li key={act.id} className="flex items-start gap-2.5 text-sm">
                    <span className="w-2 h-2 rounded-full bg-[#0F766E] mt-2 shrink-0" />
                    <div>
                      <p className="font-medium text-slate-900">{act.summary}</p>
                      <p className="text-xs text-slate-500">{formatIstDate(act.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
