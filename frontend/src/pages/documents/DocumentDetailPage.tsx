import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Download,
  FileText,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { DocumentStatusBadge } from '@/components/documents/DocumentStatusBadge';
import { getDocument, getDocumentFileUrl } from '@/lib/documents';
import { formatIstDate } from '@/lib/format';

export function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [zoom, setZoom] = useState(100);

  const docQuery = useQuery({
    queryKey: ['document', id],
    queryFn: () => getDocument(id!),
    enabled: Boolean(id),
  });

  if (docQuery.isLoading) {
    return <div className="p-8 text-center text-slate-600">Loading document...</div>;
  }

  if (docQuery.isError || !docQuery.data) {
    return (
      <div className="bg-white rounded-[8px] border border-slate-200 p-8 text-center space-y-3">
        <p className="text-lg font-semibold text-slate-900">Document not found</p>
        <Link to="/vehicles" className="text-[#1F4E79] font-medium hover:underline">
          Back to Vehicles
        </Link>
      </div>
    );
  }

  const doc = docQuery.data;
  const current = doc.currentVersion;
  const backPath =
    doc.section === 'VEHICLE'
      ? `/vehicles/${doc.ownerId}`
      : doc.section === 'DRIVER'
        ? `/drivers/${doc.ownerId}`
        : `/companies/${doc.ownerId}`;

  const inlineUrl =
    current && current.hasFile ? getDocumentFileUrl(doc.id, current.id, false) : null;
  const downloadUrl =
    current && current.hasFile ? getDocumentFileUrl(doc.id, current.id, true) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to={backPath}
            className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {doc.ownerLabel}</span>
          </Link>
        </div>
        <DocumentStatusBadge status={doc.status} daysLeft={doc.daysLeft} />
      </div>

      {/* Title Card */}
      <div className="bg-white rounded-[8px] border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {doc.label || doc.documentTypeName}
          </h1>
          <p className="text-base text-slate-600 mt-1">
            {doc.documentTypeName} • {doc.ownerLabel}
            {current?.docNumber ? ` • No: ${current.docNumber}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to={`/documents/${doc.id}/renew`}
            className="min-h-[44px] px-4 rounded-[8px] bg-[#0F766E] text-white font-semibold hover:bg-teal-800 inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Renew Document</span>
          </Link>
          {downloadUrl && (
            <a
              href={downloadUrl}
              download={current?.fileName ?? 'document'}
              className="min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white font-semibold hover:bg-[#184066] inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </a>
          )}
        </div>
      </div>

      {/* Main Grid: Preview + Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-[8px] border border-slate-200 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <span className="text-sm font-semibold text-slate-800 truncate">
              {current?.fileName ?? 'Manual entry (no file attached)'}
            </span>
            {inlineUrl && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(50, z - 25))}
                  aria-label="Zoom out"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[8px] text-slate-700 hover:bg-slate-200"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-semibold text-slate-700 w-12 text-center">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(200, z + 25))}
                  aria-label="Zoom in"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[8px] text-slate-700 hover:bg-slate-200"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="p-4 bg-[#F7F8FA] min-h-[420px] flex items-center justify-center overflow-auto">
            {!inlineUrl ? (
              <div className="text-center space-y-2 text-slate-500">
                <FileText className="w-10 h-10 mx-auto text-slate-400" />
                <p className="text-base font-medium text-slate-700">No file uploaded</p>
                <p className="text-sm">This document was recorded via manual entry.</p>
              </div>
            ) : current?.contentType === 'application/pdf' ? (
              <iframe
                title={current.fileName ?? 'Document PDF preview'}
                src={inlineUrl}
                style={{ width: `${zoom}%`, minHeight: '500px' }}
                className="bg-white rounded border border-slate-200"
              />
            ) : (
              <img
                src={inlineUrl}
                alt={current?.fileName ?? 'Document preview'}
                style={{ width: `${zoom}%`, maxWidth: 'none' }}
                className="rounded border border-slate-200 shadow-sm"
              />
            )}
          </div>
        </div>

        {/* Metadata Card */}
        <div className="space-y-4">
          <div className="bg-white rounded-[8px] border border-slate-200 p-5 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Document Metadata</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Document Type</dt>
                <dd className="font-semibold text-slate-900 text-right">{doc.documentTypeName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Document Number</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {current?.docNumber || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Issue Date</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {formatIstDate(current?.issueDate)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Expiry Date</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {doc.noExpiry ? 'No expiry' : formatIstDate(current?.expiryDate)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Uploaded On</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {formatIstDate(current?.createdAt)}
                </dd>
              </div>
            </dl>
            {current?.notes && (
              <div className="pt-3 border-t border-slate-200">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Notes
                </p>
                <p className="text-sm text-slate-700">{current.notes}</p>
              </div>
            )}
          </div>

          {/* Version Timeline */}
          <div className="bg-white rounded-[8px] border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Version History</h2>
              <span className="text-xs font-semibold text-slate-500">
                {doc.versions.length} {doc.versions.length === 1 ? 'record' : 'records'}
              </span>
            </div>
            <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {doc.versions.map((v) => (
                <div
                  key={v.id}
                  className="relative p-3.5 rounded-[8px] border border-slate-200 bg-[#F7F8FA] space-y-1.5"
                >
                  <span
                    aria-hidden="true"
                    className={
                      v.isCurrent
                        ? 'absolute -left-[22px] top-4 w-3 h-3 rounded-full bg-[#15803D] ring-4 ring-white'
                        : 'absolute -left-[22px] top-4 w-3 h-3 rounded-full bg-slate-400 ring-4 ring-white'
                    }
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      Version {v.versionNumber}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {v.isCurrent ? (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-[#15803D] border border-emerald-200">
                          Current
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-700">
                          {v.statusAtTime === 'EXPIRED' ? 'Expired' : 'History'}
                        </span>
                      )}
                    </div>
                  </div>
                  {v.docNumber && (
                    <p className="text-xs font-medium text-slate-800">No: {v.docNumber}</p>
                  )}
                  <p className="text-xs text-slate-600">
                    {formatIstDate(v.issueDate)} → {v.expiryDate ? formatIstDate(v.expiryDate) : 'No expiry'}
                  </p>
                  {typeof v.renewalGapDays === 'number' && v.renewalGapDays > 0 && (
                    <p className="text-xs font-medium text-[#B45309]">
                      Renewed {v.renewalGapDays} days after previous expiry
                    </p>
                  )}
                  <p className="text-xs text-slate-500">
                    Added {formatIstDate(v.createdAt)}
                    {v.uploadedByName ? ` by ${v.uploadedByName}` : ''}
                  </p>
                  {v.hasFile && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <a
                        href={getDocumentFileUrl(doc.id, v.id, false)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline"
                      >
                        <span>View</span>
                      </a>
                      <a
                        href={getDocumentFileUrl(doc.id, v.id, true)}
                        download={v.fileName ?? `v${v.versionNumber}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F4E79] hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{v.fileName ?? 'Download file'}</span>
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
