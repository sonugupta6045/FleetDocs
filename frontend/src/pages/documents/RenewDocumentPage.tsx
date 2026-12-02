import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  FileText,
  Info,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DocumentStatusBadge } from '@/components/documents/DocumentStatusBadge';
import { ApiError } from '@/lib/api';
import { getDocument, getDocumentFieldHints, renewDocument } from '@/lib/documents';
import { formatIstDate } from '@/lib/format';
import { cn } from '@/lib/utils';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);

export function RenewDocumentPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const docQuery = useQuery({
    queryKey: ['document', id],
    queryFn: () => getDocument(id!),
    enabled: Boolean(id),
  });

  const [docNumber, setDocNumber] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [noExpiry, setNoExpiry] = useState(false);
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [duplicateDocId, setDuplicateDocId] = useState<string | null>(null);
  const prefilledDocNumberRef = useRef<string | null>(null);

  useEffect(() => {
    if (docQuery.data && prefilledDocNumberRef.current !== docQuery.data.id) {
      prefilledDocNumberRef.current = docQuery.data.id;
      const existingNumber = docQuery.data.currentVersion?.docNumber;
      if (existingNumber) {
        setDocNumber(existingNumber);
      }
      if (docQuery.data.noExpiry) {
        setNoExpiry(true);
      }
    }
  }, [docQuery.data]);

  if (docQuery.isLoading) {
    return <div className="p-8 text-center text-slate-600">Loading document for renewal...</div>;
  }

  if (docQuery.isError || !docQuery.data) {
    return (
      <div className="bg-white rounded-[8px] border border-slate-200 p-8 text-center space-y-3">
        <p className="text-lg font-semibold text-slate-900">Document not found</p>
        <Link to="/dashboard" className="text-[#1F4E79] font-medium hover:underline">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const doc = docQuery.data;
  const current = doc.currentVersion;
  const numberHints = getDocumentFieldHints(doc.documentTypeName);

  const handleFilePicked = (file: File | null) => {
    setFileError(null);
    setDuplicateDocId(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setSelectedFile(null);
      setFileError('File exceeds maximum allowed size of 10 MB.');
      return;
    }
    if (file.type && !ALLOWED_MIME_TYPES.has(file.type)) {
      setSelectedFile(null);
      setFileError('Only PDF, JPG, and PNG files are allowed.');
      return;
    }
    setSelectedFile(file);
  };

  const handleOpenConfirm = () => {
    setDateError(null);
    setServerError(null);
    if (!noExpiry && issueDate && expiryDate && expiryDate < issueDate) {
      setDateError('Expiry date cannot be earlier than issue date.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmRenew = async (allowDuplicate = false) => {
    setIsSubmitting(true);
    setServerError(null);
    setDuplicateDocId(null);
    try {
      await renewDocument(doc.id, {
        docNumber: docNumber.trim() || undefined,
        issueDate: issueDate || undefined,
        expiryDate: noExpiry ? undefined : expiryDate || undefined,
        noExpiry,
        notes: notes.trim() || undefined,
        allowDuplicate,
        file: selectedFile,
      });
      await queryClient.invalidateQueries({ queryKey: ['document', doc.id] });
      await queryClient.invalidateQueries({ queryKey: ['documents'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(`/documents/${doc.id}`, { replace: true });
    } catch (err) {
      setConfirmOpen(false);
      if (err instanceof ApiError) {
        if (err.code === 'DUPLICATE_FILE') {
          const existingId =
            err.fieldErrors.find((f) => f.field === 'existingDocumentId')?.message ?? doc.id;
          setDuplicateDocId(existingId);
        } else if (err.code === 'FILE_TOO_LARGE' || err.code === 'FILE_TYPE_NOT_ALLOWED') {
          setFileError(err.message);
        } else if (err.code === 'DATE_RANGE_INVALID') {
          setDateError(err.message);
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError('Unable to renew document. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/documents/${doc.id}`}
          className="min-h-[44px] px-3 rounded-[8px] border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Document</span>
        </Link>
        <span className="text-sm text-slate-500">
          {doc.section} • <strong className="text-slate-900">{doc.ownerLabel}</strong>
        </span>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-slate-900">Renew {doc.documentTypeName}</h1>
        <p className="text-base text-slate-600 mt-1">
          Create a new active version while preserving full compliance history.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left (Desktop) / Top (Mobile): Current Document Summary */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-[8px] border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Current Version (v{current?.versionNumber ?? 1})
              </span>
              <DocumentStatusBadge status={doc.status} daysLeft={doc.daysLeft} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">{doc.documentTypeName}</h2>
              <p className="text-sm text-slate-600">{doc.ownerLabel}</p>
            </div>

            <dl className="space-y-2.5 text-sm border-t border-slate-200 pt-3">
              <div className="flex justify-between">
                <dt className="text-slate-500">{numberHints.numberLabel}</dt>
                <dd className="font-semibold text-slate-900">{current?.docNumber || '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Issue Date</dt>
                <dd className="font-semibold text-slate-900">{formatIstDate(current?.issueDate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Expiry Date</dt>
                <dd className="font-semibold text-slate-900">
                  {doc.noExpiry ? 'No expiry' : formatIstDate(current?.expiryDate)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-[8px] p-4 flex items-start gap-3 text-sm text-[#1F4E79]">
            <Info className="w-5 h-5 shrink-0 mt-0.5" />
            <p>
              The old version will move to history and any pending reminders for the old expiry date
              will be cancelled automatically.
            </p>
          </div>
        </div>

        {/* Right: Renewal Form */}
        <div className="lg:col-span-3 bg-white rounded-[8px] border border-slate-200 p-6 space-y-5">
          {serverError && (
            <div className="p-3 rounded-[8px] bg-red-50 border border-red-200 text-sm text-[#B91C1C] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          {duplicateDocId && (
            <div className="p-4 rounded-[8px] bg-amber-50 border border-amber-300 space-y-2.5">
              <p className="text-sm font-semibold text-slate-900">
                This file is already uploaded on this record. You can view the existing document or upload it anyway.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/documents/${duplicateDocId}`}
                  className="min-h-[40px] px-3 rounded-[8px] bg-[#1F4E79] text-white text-sm font-semibold inline-flex items-center"
                >
                  Open existing document
                </Link>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleConfirmRenew(true)}
                  className="min-h-[40px] px-3 rounded-[8px] border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                  {isSubmitting ? 'Uploading...' : 'Upload anyway'}
                </button>
                <button
                  type="button"
                  onClick={() => setDuplicateDocId(null)}
                  className="min-h-[40px] px-3 rounded-[8px] text-slate-600 text-sm font-medium hover:bg-slate-100"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="renewDocNumber" className="block text-sm font-medium text-slate-800 mb-1.5">
              {numberHints.renewNumberLabel}
            </label>
            <input
              id="renewDocNumber"
              type="text"
              placeholder={numberHints.numberPlaceholder}
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="renewIssueDate" className="block text-sm font-medium text-slate-800 mb-1.5">
                New Issue Date
              </label>
              <input
                id="renewIssueDate"
                type="date"
                value={issueDate}
                onChange={(e) => {
                  setIssueDate(e.target.value);
                  setDateError(null);
                }}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div>
              <label htmlFor="renewExpiryDate" className="block text-sm font-medium text-slate-800 mb-1.5">
                New Expiry Date
              </label>
              <input
                id="renewExpiryDate"
                type="date"
                disabled={noExpiry}
                value={noExpiry ? '' : expiryDate}
                onChange={(e) => {
                  setExpiryDate(e.target.value);
                  setDateError(null);
                }}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          {dateError && (
            <p className="text-sm text-[#B91C1C] flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{dateError}</span>
            </p>
          )}

          <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer">
            <input
              type="checkbox"
              checked={noExpiry}
              onChange={(e) => {
                setNoExpiry(e.target.checked);
                setDateError(null);
              }}
              className="w-4 h-4 rounded border-slate-300 text-[#1F4E79]"
            />
            <span className="text-sm font-medium text-slate-800">No expiry</span>
          </label>

          {/* Upload New Copy */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-800">
              Upload Renewed Copy (Optional)
            </span>
            <div className="rounded-[8px] border-2 border-dashed border-slate-300 bg-[#F7F8FA] p-5 text-center">
              <Upload className="w-6 h-6 text-[#0F766E] mx-auto mb-2" />
              <p className="text-sm text-slate-700 hidden sm:block">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[#1F4E79] font-semibold underline"
                >
                  Choose PDF, JPG, or PNG
                </button>{' '}
                up to 10 MB
              </p>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="sm:hidden min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Take photo or choose file</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*,application/pdf"
                capture="environment"
                onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
                className="hidden"
              />
            </div>

            {selectedFile && (
              <div className="p-3 rounded-[8px] border border-slate-200 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-900 truncate">
                  <FileText className="w-4 h-4 text-[#1F4E79]" />
                  <span>{selectedFile.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="min-h-[40px] px-2 text-sm text-[#B91C1C] inline-flex items-center gap-1"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remove</span>
                </button>
              </div>
            )}

            {fileError && <p className="text-sm text-[#B91C1C]">{fileError}</p>}
          </div>

          <div>
            <label htmlFor="renewNotes" className="block text-sm font-medium text-slate-800 mb-1.5">
              Renewal Notes (Optional)
            </label>
            <textarea
              id="renewNotes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={numberHints.notesPlaceholder}
              className="w-full p-3 rounded-[8px] border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <Link
              to={`/documents/${doc.id}`}
              className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 bg-white text-slate-700 font-medium inline-flex items-center"
            >
              Cancel
            </Link>
            <button
              type="button"
              onClick={handleOpenConfirm}
              className="min-h-[44px] px-5 rounded-[8px] bg-[#1F4E79] text-white font-semibold hover:bg-[#184066] inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Renew document</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="renew-confirm-title"
        >
          <div className="w-full max-w-md bg-white rounded-[8px] border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-blue-50 text-[#1F4E79] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 id="renew-confirm-title" className="text-lg font-semibold text-slate-900">
                  Renew this document?
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  The old version will move to history. Pending reminders for the old expiry will be
                  cancelled.
                </p>
              </div>
            </div>

            <div className="rounded-[8px] bg-[#F7F8FA] border border-slate-200 p-3.5 text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Record</span>
                <span className="font-semibold text-slate-900">{doc.ownerLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">New Number</span>
                <span className="font-semibold text-slate-900">{docNumber || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">New Validity</span>
                <span className="font-semibold text-[#0F766E]">
                  {noExpiry ? 'No expiry' : `${issueDate || '—'} → ${expiryDate || '—'}`}
                </span>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isSubmitting}
                className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 bg-white text-slate-700 font-medium"
              >
                Go back &amp; Review
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmRenew(false)}
                disabled={isSubmitting}
                className={cn(
                  'min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white font-semibold inline-flex items-center justify-center gap-2',
                  isSubmitting && 'opacity-60',
                )}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSubmitting ? 'Renewing...' : 'Confirm & Renew'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
