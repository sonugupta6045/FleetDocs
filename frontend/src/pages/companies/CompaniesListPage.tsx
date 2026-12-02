import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Edit2, Eye, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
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
import { deleteCompany, listCompanies, restoreCompany, type CompanyDto } from '@/lib/companies';
import { formatPhoneDisplay } from '@/lib/format';
import { cn } from '@/lib/utils';
import { CompanyFormDrawer } from './CompanyFormDrawer';

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function CompaniesListPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyDto | null>(null);
  const [deletingCompany, setDeletingCompany] = useState<CompanyDto | null>(null);

  const companiesQuery = useQuery({
    queryKey: ['companies', { search, status, page, size }],
    queryFn: () => listCompanies({ search, status, page, size }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCompany(id),
    onSuccess: () => {
      setDeletingCompany(null);
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) => restoreCompany(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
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

  const items = companiesQuery.data?.items ?? [];
  const totalElements = companiesQuery.data?.totalElements ?? 0;
  const totalPages = companiesQuery.data?.totalPages ?? 0;
  const activeCount = items.filter((c) => c.isActive && !c.deletedAt).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Companies</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#1F4E79]">
              {totalElements} Companies
            </span>
          </div>
          <p className="text-base text-slate-600 mt-1">
            Manage client companies, GST compliance, and operational licences.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingCompany(null);
            setDrawerOpen(true);
          }}
          className="min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white font-semibold hover:bg-[#184066] inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>+ Add company</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-[8px] border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-600">Total Companies</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{totalElements}</p>
          </div>
          <div className="w-10 h-10 rounded-[8px] bg-blue-50 text-[#1F4E79] flex items-center justify-center">
            <Building2 className="w-5 h-5" aria-hidden="true" />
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
          <p className="text-sm font-medium text-slate-600">Filter</p>
          <p className="text-base font-semibold text-[#0F766E] mt-2">{status}</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-[8px] border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search by company name, GSTIN, or contact..."
            aria-label="Search companies"
            className="w-full min-h-[44px] pl-9 pr-4 rounded-[8px] border border-slate-200 bg-[#F7F8FA] text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          />
        </div>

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
      </div>

      {/* Table & Cards */}
      <div className="bg-white rounded-[8px] border border-slate-200 overflow-hidden">
        {companiesQuery.isLoading ? (
          <TableSkeleton />
        ) : companiesQuery.isError ? (
          <div className="p-8 text-center text-[#B91C1C]">Failed to load companies.</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No companies added yet"
            description="Create operating entities to track GST certificates and transport licences."
            actionLabel="+ Add company"
            onAction={() => {
              setEditingCompany(null);
              setDrawerOpen(true);
            }}
          />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-3.5 px-4">Company Name</th>
                    <th className="py-3.5 px-4">GSTIN</th>
                    <th className="py-3.5 px-4">Contact Person</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Documents</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-base">
                  {items.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <span className="w-9 h-9 rounded-[8px] bg-blue-50 text-[#1F4E79] font-semibold text-sm flex items-center justify-center shrink-0">
                            {getInitials(c.name)}
                          </span>
                          <div>
                            <Link
                              to={`/companies/${c.id}`}
                              className="font-semibold text-[#1F4E79] hover:underline"
                            >
                              {c.name}
                            </Link>
                            {c.address && (
                              <p className="text-xs text-slate-500 truncate max-w-xs">{c.address}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-sm font-medium text-slate-900">
                        {c.gstNumber || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-900 font-medium">{c.contactName || '—'}</div>
                        {c.phone && (
                          <div className="text-xs text-slate-500">{formatPhoneDisplay(c.phone)}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge isActive={c.isActive} deletedAt={c.deletedAt} />
                      </td>
                      <td className="py-3.5 px-4">
                        <RecordDocumentSummaryBadge summary={c.documentSummary} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {!c.deletedAt ? (
                            <>
                              <Link
                                to={`/companies/${c.id}`}
                                className="min-h-[44px] px-3 rounded-[8px] text-sm font-medium text-[#1F4E79] hover:bg-blue-50 inline-flex items-center gap-1"
                              >
                                <Eye className="w-4 h-4" />
                                <span>View</span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCompany(c);
                                  setDrawerOpen(true);
                                }}
                                aria-label={`Edit ${c.name}`}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] text-slate-600 hover:bg-slate-100"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingCompany(c)}
                                aria-label={`Delete ${c.name}`}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] text-[#B91C1C] hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            isAdmin && (
                              <button
                                type="button"
                                onClick={() => restoreMutation.mutate(c.id)}
                                className="min-h-[44px] px-3 rounded-[8px] bg-emerald-50 text-[#15803D] font-semibold text-sm hover:bg-emerald-100 inline-flex items-center gap-1.5"
                              >
                                <RotateCcw className="w-4 h-4" />
                                <span>Restore</span>
                              </button>
                            )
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
              {items.map((c) => (
                <div key={c.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/companies/${c.id}`}
                        className="text-lg font-bold text-[#1F4E79] hover:underline"
                      >
                        {c.name}
                      </Link>
                      <p className="text-xs font-mono text-slate-600 mt-0.5">{c.gstNumber}</p>
                    </div>
                    <StatusBadge isActive={c.isActive} deletedAt={c.deletedAt} />
                  </div>

                  {(c.contactName || c.phone) && (
                    <p className="text-sm text-slate-700">
                      {c.contactName} {c.phone ? `• ${formatPhoneDisplay(c.phone)}` : ''}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <RecordDocumentSummaryBadge summary={c.documentSummary} />
                    <div className="flex items-center gap-1">
                      {!c.deletedAt ? (
                        <>
                          <Link
                            to={`/companies/${c.id}`}
                            className="min-h-[44px] px-3 rounded-[8px] text-sm font-medium text-[#1F4E79] bg-blue-50 inline-flex items-center"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCompany(c);
                              setDrawerOpen(true);
                            }}
                            aria-label={`Edit ${c.name}`}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] border border-slate-200 text-slate-700"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingCompany(c)}
                            aria-label={`Delete ${c.name}`}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] border border-red-200 text-[#B91C1C]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        isAdmin && (
                          <button
                            type="button"
                            onClick={() => restoreMutation.mutate(c.id)}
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
              itemLabel="companies"
              onPageChange={setPage}
              onSizeChange={(nextSize) => {
                setSize(nextSize);
                setPage(0);
              }}
            />
          </>
        )}
      </div>

      <CompanyFormDrawer
        open={drawerOpen}
        company={editingCompany}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => {
          setDrawerOpen(false);
          void queryClient.invalidateQueries({ queryKey: ['companies'] });
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingCompany)}
        title="Delete company?"
        description={`Are you sure you want to delete ${deletingCompany?.name ?? 'this company'}? An admin can restore it later from the Deleted filter.`}
        isSubmitting={deleteMutation.isPending}
        onCancel={() => setDeletingCompany(null)}
        onConfirm={() => {
          if (deletingCompany) deleteMutation.mutate(deletingCompany.id);
        }}
      />
    </div>
  );
}
