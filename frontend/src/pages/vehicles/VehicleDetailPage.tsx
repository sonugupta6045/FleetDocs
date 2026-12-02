import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Edit2, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { OwnerDocumentsSection } from '@/components/documents/OwnerDocumentsSection';
import { ConfirmDeleteDialog } from '@/components/master/ConfirmDeleteDialog';
import { DetailTabs, type DetailTabKey } from '@/components/master/DetailTabs';
import { StatusBadge } from '@/components/master/StatusBadge';
import { formatIstDate } from '@/lib/format';
import { deleteVehicle, getVehicle } from '@/lib/vehicles';
import { VehicleFormDrawer } from './VehicleFormDrawer';

export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<DetailTabKey>('documents');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const vehicleQuery = useQuery({
    queryKey: ['vehicle', id],
    queryFn: () => getVehicle(id!),
    enabled: Boolean(id),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteVehicle(id!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      navigate('/vehicles', { replace: true });
    },
  });

  if (vehicleQuery.isLoading) {
    return <div className="p-8 text-center text-slate-600">Loading vehicle details...</div>;
  }

  if (vehicleQuery.isError || !vehicleQuery.data) {
    return (
      <div className="bg-white rounded-[8px] border border-slate-200 p-8 text-center space-y-3">
        <p className="text-lg font-semibold text-slate-900">Vehicle not found</p>
        <Link to="/vehicles" className="inline-flex items-center gap-2 text-[#1F4E79] font-medium hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Vehicles</span>
        </Link>
      </div>
    );
  }

  const vehicle = vehicleQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/vehicles"
            className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Vehicles</span>
          </Link>
          <span className="text-sm text-slate-500">
            Vehicles / <strong className="text-slate-900">{vehicle.displayNumber}</strong>
          </span>
        </div>
        <span className="text-sm text-slate-500">
          Last updated: {formatIstDate(vehicle.updatedAt)}
        </span>
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-[8px] border border-slate-200 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center rounded-[8px] border border-slate-300 bg-white overflow-hidden">
            <span className="px-2.5 py-3 bg-[#1F4E79] text-white text-xs font-bold">IND</span>
            <span className="px-4 py-2 text-lg font-bold tracking-wider text-slate-900">
              {vehicle.displayNumber}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge isActive={vehicle.isActive} deletedAt={vehicle.deletedAt} />
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                {vehicle.vehicleType}
              </span>
              {vehicle.capacityTons != null && (
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                  {vehicle.capacityTons} T
                </span>
              )}
            </div>
            <p className="text-base text-slate-600">
              {vehicle.makeModel || 'No make/model recorded'}
              {vehicle.year ? ` • ${vehicle.year}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 bg-white text-slate-800 font-medium hover:bg-slate-50 inline-flex items-center gap-2"
          >
            <Edit2 className="w-4 h-4" aria-hidden="true" />
            <span>Edit vehicle</span>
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

      {/* Tabs */}
      <DetailTabs activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === 'overview' && (
        <div className="bg-white rounded-[8px] border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Registration Number</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{vehicle.displayNumber}</p>
            <p className="text-xs text-slate-500 mt-0.5">Normalized: {vehicle.vehicleNumber}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vehicle Type</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{vehicle.vehicleType}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payload Capacity</p>
            <p className="text-base font-semibold text-slate-900 mt-1">
              {vehicle.capacityTons != null ? `${vehicle.capacityTons} T` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Make &amp; Model</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{vehicle.makeModel || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Year</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{vehicle.year || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Created On</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{formatIstDate(vehicle.createdAt)}</p>
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <OwnerDocumentsSection
          section="VEHICLE"
          ownerId={vehicle.id}
          ownerLabel={vehicle.displayNumber}
        />
      )}

      {activeTab === 'history' && (
        <div className="bg-white rounded-[8px] border border-slate-200 p-8 text-center text-slate-600">
          Audit history for this vehicle will be displayed here in the Admin Audit Log view.
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="bg-white rounded-[8px] border border-slate-200 p-8 text-center text-slate-600">
          Expiry alerts for this vehicle will appear here once documents are uploaded in Phase 3 &amp; 4.
        </div>
      )}

      <VehicleFormDrawer
        open={editOpen}
        vehicle={vehicle}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false);
          void queryClient.invalidateQueries({ queryKey: ['vehicle', id] });
          void queryClient.invalidateQueries({ queryKey: ['vehicles'] });
        }}
      />

      <ConfirmDeleteDialog
        open={deleteOpen}
        title="Delete vehicle?"
        description={`Are you sure you want to delete ${vehicle.displayNumber}? An admin can restore it later.`}
        isSubmitting={deleteMutation.isPending}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
