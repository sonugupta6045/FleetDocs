import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit2, Eye, Plus, RotateCcw, Search, Trash2, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  getPageComplianceSummary,
  RecordDocumentSummaryBadge,
} from '@/components/documents/RecordDocumentSummaryBadge';
import { ConfirmDeleteDialog } from '@/components/master/ConfirmDeleteDialog';
import { PaginationBar } from '@/components/master/PaginationBar';
import { StatusBadge } from '@/components/master/StatusBadge';
import { EmptyState } from '@/components/system/EmptyState';
import { TableSkeleton } from '@/components/system/Skeletons';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';
import {
  deleteVehicle,
  listVehicles,
  restoreVehicle,
  type VehicleDto,
} from '@/lib/vehicles';
import { VehicleFormDrawer } from './VehicleFormDrawer';

const VEHICLE_TYPE_FILTERS = ['', 'Truck', 'Tanker', 'Mini truck', 'Trailer'];

export function VehiclesListPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [type, setType] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<VehicleDto | null>(null);
  const [deletingVehicle, setDeletingVehicle] = useState<VehicleDto | null>(null);

  const vehiclesQuery = useQuery({
    queryKey: ['vehicles', { search, status, type, page, size }],
    queryFn: () => listVehicles({ search, status, type, page, size }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteVehicle(id),
    onSuccess: () => {
      setDeletingVehicle(null);
      void queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) => restoreVehicle(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });

  const statusChips = isAdmin
    ? [
        { key: 'ALL', label: 'All' },
        { key: 'ACTIVE', label: 'Active' },
        { key: 'INACTIVE', label: 'Inactive' },
        { key: 'DELETED', label: 'Deleted' },
      ]
    : [
        { key: 'ALL', label: 'All' },
        { key: 'ACTIVE', label: 'Active' },
        { key: 'INACTIVE', label: 'Inactive' },
      ];

  const items = vehiclesQuery.data?.items ?? [];
  const totalElements = vehiclesQuery.data?.totalElements ?? 0;
  const totalPages = vehiclesQuery.data?.totalPages ?? 0;
  const activeCount = items.filter((v) => v.isActive && !v.deletedAt).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Vehicles</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#1F4E79]">
              {totalElements} Vehicles
            </span>
          </div>
          <p className="text-base text-slate-600 mt-1">
            Manage commercial vehicles, payload capacities, and compliance status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingVehicle(null);
            setDrawerOpen(true);
          }}
          className="min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white font-semibold hover:bg-[#184066] inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>+ Add vehicle</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-[8px] border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-600">Total Matching</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{totalElements}</p>
          </div>
          <div className="w-10 h-10 rounded-[8px] bg-blue-50 text-[#1F4E79] flex items-center justify-center">
            <Truck className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="bg-white rounded-[8px] border border-slate-200 p-4">
          <p className="text-sm font-medium text-slate-600">Active on Page</p>
          <p className="text-2xl font-bold text-[#15803D] mt-1">{activeCount}</p>
        </div>
        <div className="bg-white rounded-[8px] border border-slate-200 p-4">
          <p className="text-sm font-medium text-slate-600">Document Compliance</p>
          <p className="text-base font-semibold text-slate-800 mt-2">
            {getPageComplianceSummary(items)}
          </p>
        </div>
        <div className="bg-white rounded-[8px] border border-slate-200 p-4">
          <p className="text-sm font-medium text-slate-600">Registry Filter</p>
          <p className="text-base font-semibold text-[#0F766E] mt-2">{status}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-[8px] border border-slate-200 p-4 space-y-3">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search by vehicle number (e.g. MH 12) or model..."
            aria-label="Search vehicles"
            className="w-full min-h-[44px] pl-9 pr-4 rounded-[8px] border border-slate-200 bg-[#F7F8FA] text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 mr-1">
              Status:
            </span>
            {statusChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => {
                  setStatus(chip.key);
                  setPage(0);
                }}
                className={cn(
                  'min-h-[36px] px-3 rounded-full text-sm font-medium transition-colors',
                  status === chip.key
                    ? 'bg-[#1F4E79] text-white font-semibold'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 mr-1">
              Type:
            </span>
            {VEHICLE_TYPE_FILTERS.map((t) => (
              <button
                key={t || 'ALL'}
                type="button"
                onClick={() => {
                  setType(t);
                  setPage(0);
                }}
                className={cn(
                  'min-h-[36px] px-3 rounded-full text-sm font-medium transition-colors',
                  type === t
                    ? 'bg-[#0F766E] text-white font-semibold'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                )}
              >
                {t || 'All'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table (Desktop) & Cards (Mobile) */}
      <div className="bg-white rounded-[8px] border border-slate-200 overflow-hidden">
        {vehiclesQuery.isLoading ? (
          <TableSkeleton />
        ) : vehiclesQuery.isError ? (
          <div className="p-8 text-center text-[#B91C1C]">Failed to load vehicles.</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No vehicles added yet"
            description="Add your commercial trucks, trailers, or tankers to start tracking compliance documents."
            actionLabel="+ Add vehicle"
            onAction={() => {
              setEditingVehicle(null);
              setDrawerOpen(true);
            }}
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-3.5 px-4">Vehicle Number</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Make / Model</th>
                    <th className="py-3.5 px-4">Payload</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Documents</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-base">
                  {items.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        <Link to={`/vehicles/${v.id}`} className="text-[#1F4E79] hover:underline">
                          {v.displayNumber}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{v.vehicleType}</td>
                      <td className="py-3.5 px-4 text-slate-700">{v.makeModel || '—'}</td>
                      <td className="py-3.5 px-4 text-slate-900 font-medium">
                        {v.capacityTons != null ? `${v.capacityTons} T` : '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge isActive={v.isActive} deletedAt={v.deletedAt} />
                      </td>
                      <td className="py-3.5 px-4">
                        <RecordDocumentSummaryBadge summary={v.documentSummary} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {!v.deletedAt && (
                            <>
                              <Link
                                to={`/vehicles/${v.id}`}
                                className="min-h-[44px] px-3 rounded-[8px] text-sm font-medium text-[#1F4E79] hover:bg-blue-50 inline-flex items-center gap-1"
                              >
                                <Eye className="w-4 h-4" aria-hidden="true" />
                                <span>View</span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingVehicle(v);
                                  setDrawerOpen(true);
                                }}
                                aria-label={`Edit ${v.displayNumber}`}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] text-slate-600 hover:bg-slate-100"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingVehicle(v)}
                                aria-label={`Delete ${v.displayNumber}`}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] text-[#B91C1C] hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {v.deletedAt && isAdmin && (
                            <button
                              type="button"
                              onClick={() => restoreMutation.mutate(v.id)}
                              disabled={restoreMutation.isPending}
                              className="min-h-[44px] px-3 rounded-[8px] bg-emerald-50 text-[#15803D] font-semibold text-sm hover:bg-emerald-100 inline-flex items-center gap-1.5"
                            >
                              <RotateCcw className="w-4 h-4" aria-hidden="true" />
                              <span>Restore</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-200">
              {items.map((v) => (
                <div key={v.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/vehicles/${v.id}`}
                        className="text-lg font-bold text-[#1F4E79] hover:underline"
                      >
                        {v.displayNumber}
                      </Link>
                      <p className="text-sm text-slate-600">
                        {v.vehicleType} {v.capacityTons != null ? `• ${v.capacityTons} T` : ''}
                      </p>
                    </div>
                    <StatusBadge isActive={v.isActive} deletedAt={v.deletedAt} />
                  </div>

                  {v.makeModel && <p className="text-sm text-slate-700">{v.makeModel}</p>}

                  <div className="flex items-center justify-between pt-1">
                    <RecordDocumentSummaryBadge summary={v.documentSummary} />
                    <div className="flex items-center gap-1">
                      {!v.deletedAt ? (
                        <>
                          <Link
                            to={`/vehicles/${v.id}`}
                            className="min-h-[44px] px-3 rounded-[8px] text-sm font-medium text-[#1F4E79] bg-blue-50 inline-flex items-center"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingVehicle(v);
                              setDrawerOpen(true);
                            }}
                            aria-label={`Edit ${v.displayNumber}`}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] border border-slate-200 text-slate-700"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingVehicle(v)}
                            aria-label={`Delete ${v.displayNumber}`}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] border border-red-200 text-[#B91C1C]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        isAdmin && (
                          <button
                            type="button"
                            onClick={() => restoreMutation.mutate(v.id)}
                            className="min-h-[44px] px-3 rounded-[8px] bg-emerald-50 text-[#15803D] font-semibold text-sm inline-flex items-center gap-1.5"
                          >
                            <RotateCcw className="w-4 h-4" />
                            <span>Restore</span>
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <PaginationBar
              page={page}
              size={size}
              totalElements={totalElements}
              totalPages={totalPages}
              itemLabel="vehicles"
              onPageChange={setPage}
              onSizeChange={(nextSize) => {
                setSize(nextSize);
                setPage(0);
              }}
            />
          </>
        )}
      </div>

      <VehicleFormDrawer
        open={drawerOpen}
        vehicle={editingVehicle}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => {
          setDrawerOpen(false);
          void queryClient.invalidateQueries({ queryKey: ['vehicles'] });
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingVehicle)}
        title="Delete vehicle?"
        description={`Are you sure you want to delete ${deletingVehicle?.displayNumber ?? 'this vehicle'}? An admin can restore it later from the Deleted filter.`}
        isSubmitting={deleteMutation.isPending}
        onCancel={() => setDeletingVehicle(null)}
        onConfirm={() => {
          if (deletingVehicle) deleteMutation.mutate(deletingVehicle.id);
        }}
      />
    </div>
  );
}
