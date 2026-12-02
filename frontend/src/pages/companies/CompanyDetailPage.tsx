import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Edit2, Mail, MapPin, Phone, Trash2, User } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { OwnerDocumentsSection } from '@/components/documents/OwnerDocumentsSection';
import { ConfirmDeleteDialog } from '@/components/master/ConfirmDeleteDialog';
import { DetailTabs, type DetailTabKey } from '@/components/master/DetailTabs';
import { StatusBadge } from '@/components/master/StatusBadge';
import { deleteCompany, getCompany } from '@/lib/companies';
import { formatIstDate, formatPhoneDisplay } from '@/lib/format';
import { CompanyFormDrawer } from './CompanyFormDrawer';

export function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<DetailTabKey>('documents');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const companyQuery = useQuery({
    queryKey: ['company', id],
    queryFn: () => getCompany(id!),
    enabled: Boolean(id),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteCompany(id!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
      navigate('/companies', { replace: true });
    },
  });

  if (companyQuery.isLoading) {
    return <div className="p-8 text-center text-slate-600">Loading company details...</div>;
  }

  if (companyQuery.isError || !companyQuery.data) {
    return (
      <div className="bg-white rounded-[8px] border border-slate-200 p-8 text-center space-y-3">
        <p className="text-lg font-semibold text-slate-900">Company not found</p>
        <Link to="/companies" className="inline-flex items-center gap-2 text-[#1F4E79] font-medium hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Companies</span>
        </Link>
      </div>
    );
  }

  const company = companyQuery.data;
  const initials = company.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/companies"
            className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Companies</span>
          </Link>
          <span className="text-sm text-slate-500">
            Companies / <strong className="text-slate-900">{company.name}</strong>
          </span>
        </div>
        <span className="text-sm text-slate-500">Last updated: {formatIstDate(company.updatedAt)}</span>
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-[8px] border border-slate-200 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-[8px] bg-[#1F4E79] text-white font-bold text-lg flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">{company.name}</h1>
              <StatusBadge isActive={company.isActive} deletedAt={company.deletedAt} />
            </div>

            {company.gstNumber && (
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[8px] bg-slate-100 text-xs font-mono font-semibold text-slate-800">
                <span>GSTIN: {company.gstNumber}</span>
              </div>
            )}

            {company.address && (
              <p className="text-sm text-slate-600 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span>{company.address}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-700">
              {company.contactName && (
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  <span>{company.contactName}</span>
                </span>
              )}
              {company.phone && (
                <a
                  href={`tel:${company.phone}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#1F4E79] hover:underline"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>{formatPhoneDisplay(company.phone)}</span>
                </a>
              )}
              {company.email && (
                <a
                  href={`mailto:${company.email}`}
                  className="inline-flex items-center gap-1.5 text-slate-700 hover:underline"
                >
                  <Mail className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  <span>{company.email}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 bg-white text-slate-800 font-medium hover:bg-slate-50 inline-flex items-center gap-2"
          >
            <Edit2 className="w-4 h-4" aria-hidden="true" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="min-h-[44px] px-4 rounded-[8px] border border-red-200 bg-red-50 text-[#B91C1C] font-medium hover:bg-red-100 inline-flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      <DetailTabs activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === 'overview' && (
        <div className="bg-white rounded-[8px] border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Company Name</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{company.name}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">GSTIN</p>
            <p className="text-base font-mono font-semibold text-slate-900 mt-1">{company.gstNumber || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Contact Person</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{company.contactName || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Phone</p>
            {company.phone ? (
              <a href={`tel:${company.phone}`} className="text-base font-semibold text-[#1F4E79] hover:underline mt-1 inline-block">
                {formatPhoneDisplay(company.phone)}
              </a>
            ) : (
              <p className="text-base text-slate-600 mt-1">—</p>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Email</p>
            <p className="text-base text-slate-900 mt-1">{company.email || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Added On</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{formatIstDate(company.createdAt)}</p>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Registered Address</p>
            <p className="text-base text-slate-900 mt-1">{company.address || '—'}</p>
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <OwnerDocumentsSection
          section="COMPANY"
          ownerId={company.id}
          ownerLabel={company.name}
        />
      )}

      {activeTab === 'history' && (
        <div className="bg-white rounded-[8px] border border-slate-200 p-8 text-center text-slate-600">
          Audit history for this company will be displayed here in the Admin Audit Log view.
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="bg-white rounded-[8px] border border-slate-200 p-8 text-center text-slate-600">
          Expiry alerts for this company will appear here once documents are uploaded in Phase 3 &amp; 4.
        </div>
      )}

      <CompanyFormDrawer
        open={editOpen}
        company={company}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false);
          void queryClient.invalidateQueries({ queryKey: ['company', id] });
          void queryClient.invalidateQueries({ queryKey: ['companies'] });
        }}
      />

      <ConfirmDeleteDialog
        open={deleteOpen}
        title="Delete company?"
        description={`Are you sure you want to delete ${company.name}? An admin can restore it later.`}
        isSubmitting={deleteMutation.isPending}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
