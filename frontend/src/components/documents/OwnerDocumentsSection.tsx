import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, FileText, Plus, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DocumentStatusBadge } from '@/components/documents/DocumentStatusBadge';
import {
  listDocumentsByOwner,
  listDocumentTypes,
  type DocumentDto,
  type OwnerCategory,
} from '@/lib/documents';
import { formatIstDate } from '@/lib/format';
import { AddDocumentDrawer } from '@/pages/documents/AddDocumentDrawer';

interface OwnerDocumentsSectionProps {
  section: OwnerCategory;
  ownerId: string;
  ownerLabel: string;
}

export function OwnerDocumentsSection({
  section,
  ownerId,
  ownerLabel,
}: OwnerDocumentsSectionProps) {
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedTypeId, setSelectedTypeId] = useState<string | undefined>(undefined);

  const typesQuery = useQuery({
    queryKey: ['document-types', section],
    queryFn: () => listDocumentTypes(section),
  });

  const docsQuery = useQuery({
    queryKey: ['documents', section, ownerId],
    queryFn: () => listDocumentsByOwner(section, ownerId),
  });

  const docTypes = typesQuery.data ?? [];
  const docs = docsQuery.data ?? [];

  const docsByTypeId = new Map<string, DocumentDto>();
  for (const d of docs) {
    if (!docsByTypeId.has(d.documentTypeId)) {
      docsByTypeId.set(d.documentTypeId, d);
    }
  }

  const uploadedCount = docTypes.filter((dt) => docsByTypeId.has(dt.id)).length;
  const totalTypes = docTypes.length;
  const pct = totalTypes > 0 ? Math.round((uploadedCount / totalTypes) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-[8px] border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold text-slate-900">Document Health</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
              {uploadedCount} of {totalTypes} uploaded
            </span>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Upload PDF, JPG, or PNG files, or record document dates manually.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-36">
            <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
              <span>Compliance</span>
              <span>{pct}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full bg-[#15803D]" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedTypeId(undefined);
              setDrawerOpen(true);
            }}
            className="min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white text-sm font-semibold hover:bg-[#184066] inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>+ Upload Document</span>
          </button>
        </div>
      </div>

      {typesQuery.isLoading || docsQuery.isLoading ? (
        <div className="p-8 text-center text-slate-600">Loading documents...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {docTypes.map((dt) => {
            const existing = docsByTypeId.get(dt.id);
            const current = existing?.currentVersion;

            return (
              <div
                key={dt.id}
                className={
                  existing
                    ? 'bg-white rounded-[8px] border border-slate-200 p-4 flex flex-col justify-between gap-4'
                    : 'bg-white rounded-[8px] border border-dashed border-slate-300 p-4 flex flex-col justify-between gap-4'
                }
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-[8px] bg-blue-50 text-[#1F4E79] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-base font-semibold text-slate-900">{dt.name}</h3>
                          {dt.isMandatory === false && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[11px] font-medium text-slate-600">
                              Optional
                            </span>
                          )}
                        </div>
                        {current?.docNumber && (
                          <p className="text-xs text-slate-500">No: {current.docNumber}</p>
                        )}
                      </div>
                    </div>
                    <DocumentStatusBadge
                      status={existing ? existing.status : 'MISSING'}
                      daysLeft={existing?.daysLeft}
                    />
                  </div>

                  {existing ? (
                    <div className="mt-4 rounded-[8px] bg-[#F7F8FA] p-3 text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Expiry</span>
                        <span className="font-semibold text-slate-900">
                          {existing.noExpiry ? 'No expiry' : formatIstDate(current?.expiryDate)}
                        </span>
                      </div>
                      {current?.fileName && (
                        <p className="text-xs text-slate-600 truncate">File: {current.fileName}</p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-4 rounded-[8px] bg-[#F7F8FA] p-3 text-sm text-slate-600">
                      No document uploaded yet.
                    </div>
                  )}
                </div>

                {existing ? (
                  <Link
                    to={`/documents/${existing.id}`}
                    className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-white text-[#1F4E79] font-semibold text-sm hover:bg-blue-50 flex items-center justify-center gap-2"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>View Document</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTypeId(dt.id);
                      setDrawerOpen(true);
                    }}
                    className="w-full min-h-[44px] px-3 rounded-[8px] bg-[#1F4E79] text-white font-semibold text-sm hover:bg-[#184066] flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>Upload Document</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <AddDocumentDrawer
        open={drawerOpen}
        section={section}
        ownerId={ownerId}
        ownerLabel={ownerLabel}
        documentTypes={docTypes}
        defaultDocumentTypeId={selectedTypeId}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => {
          setDrawerOpen(false);
          void queryClient.invalidateQueries({ queryKey: ['documents', section, ownerId] });
        }}
      />
    </div>
  );
}
