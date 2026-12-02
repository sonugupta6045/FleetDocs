import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Edit2, Plus, Trash2, X } from 'lucide-react';
import { ApiError } from '@/lib/api';
import type { OwnerCategory } from '@/lib/documents';
import {
  createAdminDocumentType,
  deleteAdminDocumentType,
  listAdminDocumentTypes,
  updateAdminDocumentType,
  type AdminDocumentTypeDto,
} from '@/lib/settings';
import { cn } from '@/lib/utils';

export function DocumentTypesSettingsPage() {
  const queryClient = useQueryClient();
  const [sectionFilter, setSectionFilter] = useState<'ALL' | OwnerCategory>('ALL');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<AdminDocumentTypeDto | null>(null);

  const [name, setName] = useState('');
  const [ownerCategory, setOwnerCategory] = useState<OwnerCategory>('VEHICLE');
  const [isMandatory, setIsMandatory] = useState(false);
  const [noExpiry, setNoExpiry] = useState(false);
  const [reminderInput, setReminderInput] = useState('30, 15, 7, 1');
  const [isActive, setIsActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const typesQuery = useQuery({
    queryKey: ['admin-document-types'],
    queryFn: () => listAdminDocumentTypes(),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const reminderDays = reminderInput
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n) && n > 0);
      const payload = {
        name: name.trim(),
        ownerCategory,
        isMandatory,
        noExpiry,
        reminderDays: reminderDays.length > 0 ? reminderDays : [30, 15, 7, 1],
        isActive,
      };
      return editing
        ? updateAdminDocumentType(editing.id, payload)
        : createAdminDocumentType(payload);
    },
    onSuccess: () => {
      setDrawerOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['admin-document-types'] });
      void queryClient.invalidateQueries({ queryKey: ['document-types'] });
    },
    onError: (err) => {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to save document type');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminDocumentType(id),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-document-types'] });
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : 'Cannot delete document type');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (dt: AdminDocumentTypeDto) =>
      updateAdminDocumentType(dt.id, {
        name: dt.name,
        ownerCategory: dt.ownerCategory,
        noExpiry: dt.noExpiry,
        isMandatory: !dt.isMandatory,
        reminderDays: dt.reminderDays,
        isActive: dt.isActive,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-document-types'] });
    },
  });

  const openModal = (dt?: AdminDocumentTypeDto) => {
    setErrorMsg(null);
    if (dt) {
      setEditing(dt);
      setName(dt.name);
      setOwnerCategory(dt.ownerCategory);
      setIsMandatory(dt.isMandatory);
      setNoExpiry(dt.noExpiry);
      setReminderInput(dt.reminderDays.join(', '));
      setIsActive(dt.isActive);
    } else {
      setEditing(null);
      setName('');
      setOwnerCategory('VEHICLE');
      setIsMandatory(false);
      setNoExpiry(false);
      setReminderInput('30, 15, 7, 1');
      setIsActive(true);
    }
    setDrawerOpen(true);
  };

  const items = (typesQuery.data ?? []).filter(
    (dt) => sectionFilter === 'ALL' || dt.ownerCategory === sectionFilter,
  );

  return (
    <div className="bg-white rounded-[8px] border border-slate-200 overflow-hidden">
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Document Types</h2>
          <p className="text-sm text-slate-600">
            Manage mandatory flags, reminder offsets, and active status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white text-sm font-semibold hover:bg-[#184066] inline-flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add document type</span>
        </button>
      </div>

      <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap gap-1.5 bg-slate-50">
        {(['ALL', 'VEHICLE', 'DRIVER', 'COMPANY'] as const).map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setSectionFilter(sec)}
            className={cn(
              'min-h-[36px] px-3 rounded-full text-xs font-semibold',
              sectionFilter === sec ? 'bg-[#1F4E79] text-white' : 'bg-white text-slate-700 border border-slate-200',
            )}
          >
            {sec === 'ALL' ? 'All Sections' : sec}
          </button>
        ))}
      </div>

      {actionError && (
        <div className="m-4 p-3 rounded-[8px] bg-red-50 border border-red-200 text-sm text-[#B91C1C] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {typesQuery.isLoading ? (
        <div className="p-8 text-center text-slate-500">Loading document types...</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <th className="py-3 px-4">Section</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Mandatory</th>
                <th className="py-3 px-4">Reminder Days</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {items.map((dt) => (
                <tr key={dt.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-700">{dt.ownerCategory}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {dt.name}
                    {dt.noExpiry && (
                      <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 text-xs text-slate-600">
                        No expiry
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleMutation.mutate(dt)}
                      className={cn(
                        'px-2.5 py-1 rounded-full text-xs font-semibold',
                        dt.isMandatory
                          ? 'bg-blue-50 text-[#1F4E79] border border-blue-200'
                          : 'bg-slate-100 text-slate-600',
                      )}
                    >
                      {dt.isMandatory ? 'Mandatory' : 'Optional'}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1">
                      {dt.reminderDays.map((d) => (
                        <span
                          key={d}
                          className="px-2 py-0.5 rounded bg-slate-100 text-xs font-semibold text-slate-700"
                        >
                          {d}d
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={cn(
                        'px-2.5 py-1 rounded-full text-xs font-semibold',
                        dt.isActive
                          ? 'bg-emerald-50 text-[#15803D]'
                          : 'bg-slate-100 text-slate-600',
                      )}
                    >
                      {dt.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openModal(dt)}
                        aria-label={`Edit ${dt.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[8px] text-slate-600 hover:bg-slate-100"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(dt.id)}
                        aria-label={`Delete ${dt.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[8px] text-[#B91C1C] hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dt-modal-title"
        >
          <div className="w-full max-w-md bg-white rounded-[8px] border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="dt-modal-title" className="text-lg font-bold text-slate-900">
                {editing ? 'Edit Document Type' : 'Add Document Type'}
              </h3>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[8px] text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <p className="text-sm text-[#B91C1C] bg-red-50 p-2.5 rounded-[8px]">{errorMsg}</p>
            )}

            <div>
              <label htmlFor="dtName" className="block text-sm font-medium text-slate-800 mb-1">
                Document Type Name
              </label>
              <input
                id="dtName"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base"
              />
            </div>

            <div>
              <label htmlFor="dtSection" className="block text-sm font-medium text-slate-800 mb-1">
                Section
              </label>
              <select
                id="dtSection"
                disabled={Boolean(editing)}
                value={ownerCategory}
                onChange={(e) => setOwnerCategory(e.target.value as OwnerCategory)}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 bg-white text-base disabled:bg-slate-100"
              >
                <option value="VEHICLE">VEHICLE</option>
                <option value="DRIVER">DRIVER</option>
                <option value="COMPANY">COMPANY</option>
              </select>
            </div>

            <div>
              <label htmlFor="dtReminders" className="block text-sm font-medium text-slate-800 mb-1">
                Reminder Days (comma separated)
              </label>
              <input
                id="dtReminders"
                type="text"
                value={reminderInput}
                onChange={(e) => setReminderInput(e.target.value)}
                placeholder="30, 15, 7, 1"
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="inline-flex items-center gap-2 text-sm text-slate-800">
                <input
                  type="checkbox"
                  checked={isMandatory}
                  onChange={(e) => setIsMandatory(e.target.checked)}
                />
                <span>Mandatory document</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-800">
                <input
                  type="checkbox"
                  checked={noExpiry}
                  onChange={(e) => setNoExpiry(e.target.checked)}
                />
                <span>No expiry</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-800">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Active</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 text-slate-700 font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending}
                className="min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white font-semibold"
              >
                {saveMutation.isPending ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
