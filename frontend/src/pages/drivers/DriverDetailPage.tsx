import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Edit2, IdCard, MapPin, Phone, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { OwnerDocumentsSection } from '@/components/documents/OwnerDocumentsSection';
import { ConfirmDeleteDialog } from '@/components/master/ConfirmDeleteDialog';
import { DetailTabs, type DetailTabKey } from '@/components/master/DetailTabs';
import { StatusBadge } from '@/components/master/StatusBadge';
import { deleteDriver, getDriver } from '@/lib/drivers';
import { formatIstDate, formatPhoneDisplay } from '@/lib/format';
import { DriverFormDrawer } from './DriverFormDrawer';

export function DriverDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<DetailTabKey>('documents');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const driverQuery = useQuery({
    queryKey: ['driver', id],
    queryFn: () => getDriver(id!),
    enabled: Boolean(id),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteDriver(id!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['drivers'] });
      navigate('/drivers', { replace: true });
    },
  });

  if (driverQuery.isLoading) {
    return <div className="p-8 text-center text-slate-600">Loading driver details...</div>;
  }

  if (driverQuery.isError || !driverQuery.data) {
    return (
      <div className="bg-white rounded-[8px] border border-slate-200 p-8 text-center space-y-3">
        <p className="text-lg font-semibold text-slate-900">Driver not found</p>
        <Link to="/drivers" className="inline-flex items-center gap-2 text-[#1F4E79] font-medium hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Drivers</span>
        </Link>
      </div>
    );
  }

  const driver = driverQuery.data;
  const initials = driver.fullName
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
            to="/drivers"
            className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Drivers</span>
          </Link>
          <span className="text-sm text-slate-500">
            Drivers / <strong className="text-slate-900">{driver.fullName}</strong>
          </span>
        </div>
        <span className="text-sm text-slate-500">Last updated: {formatIstDate(driver.updatedAt)}</span>
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-[8px] border border-slate-200 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#1F4E79] text-white font-bold text-lg flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">{driver.fullName}</h1>
              <StatusBadge isActive={driver.isActive} deletedAt={driver.deletedAt} />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-base text-slate-700">
              {driver.phone && (
                <a
                  href={`tel:${driver.phone}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#1F4E79] hover:underline"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>{formatPhoneDisplay(driver.phone)}</span>
                </a>
              )}
              {driver.licenseNumber && (
                <span className="inline-flex items-center gap-1.5 text-slate-700">
                  <IdCard className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  <span>Licence No: {driver.licenseNumber}</span>
                </span>
              )}
            </div>
            {driver.address && (
              <p className="text-sm text-slate-600 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span>{driver.address}</span>
              </p>
            )}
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
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Full Name</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{driver.fullName}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Phone</p>
            {driver.phone ? (
              <a
                href={`tel:${driver.phone}`}
                className="text-base font-semibold text-[#1F4E79] hover:underline mt-1 inline-block"
              >
                {formatPhoneDisplay(driver.phone)}
              </a>
            ) : (
              <p className="text-base text-slate-600 mt-1">—</p>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Licence Number</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{driver.licenseNumber || '—'}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Address</p>
            <p className="text-base text-slate-900 mt-1">{driver.address || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Added On</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{formatIstDate(driver.createdAt)}</p>
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <OwnerDocumentsSection
          section="DRIVER"
          ownerId={driver.id}
          ownerLabel={driver.fullName}
        />
      )}

      {activeTab === 'history' && (
        <div className="bg-white rounded-[8px] border border-slate-200 p-8 text-center text-slate-600">
          Audit history for this driver will be displayed here in the Admin Audit Log view.
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="bg-white rounded-[8px] border border-slate-200 p-8 text-center text-slate-600">
          Expiry alerts for this driver will appear here once documents are uploaded in Phase 3 &amp; 4.
        </div>
      )}

      <DriverFormDrawer
        open={editOpen}
        driver={driver}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false);
          void queryClient.invalidateQueries({ queryKey: ['driver', id] });
          void queryClient.invalidateQueries({ queryKey: ['drivers'] });
        }}
      />

      <ConfirmDeleteDialog
        open={deleteOpen}
        title="Delete driver?"
        description={`Are you sure you want to delete ${driver.fullName}? An admin can restore it later.`}
        isSubmitting={deleteMutation.isPending}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
