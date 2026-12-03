import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, Camera, FileText, Trash2, Upload, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ApiError } from '@/lib/api';
import { useEscapeKey } from '@/lib/useEscapeKey';
import {
  createDocument,
  getDocumentFieldHints,
  type DocumentDto,
  type DocumentTypeDto,
  type OwnerCategory,
} from '@/lib/documents';
import { cn } from '@/lib/utils';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);

interface AddDocumentDrawerProps {
  open: boolean;
  section: OwnerCategory;
  ownerId: string;
  ownerLabel: string;
  documentTypes: DocumentTypeDto[];
  defaultDocumentTypeId?: string;
  onClose: () => void;
  onSaved: (saved: DocumentDto) => void;
}

function formatDateInWords(dateStr: string, prefix: string): string | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  const formatted = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((date.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return `${prefix} on ${formatted}, today`;
  if (diffDays > 0) return `${prefix} on ${formatted}, ${diffDays} days from today`;
  return `${prefix} on ${formatted}, ${Math.abs(diffDays)} days ago`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AddDocumentDrawer({
  open,
  section,
  ownerId,
  ownerLabel,
  documentTypes,
  defaultDocumentTypeId,
  onClose,
  onSaved,
}: AddDocumentDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<'upload' | 'manual'>('upload');
  const [documentTypeId, setDocumentTypeId] = useState('');
  const [label, setLabel] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [noExpiry, setNoExpiry] = useState(false);
  const [notes, setNotes] = useState('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [pastExpiryConfirmOpen, setPastExpiryConfirmOpen] = useState(false);
  const [duplicateDocId, setDuplicateDocId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode('upload');
    const initialType =
      defaultDocumentTypeId || documentTypes[0]?.id || '';
    setDocumentTypeId(initialType);
    const foundType = documentTypes.find((dt) => dt.id === initialType);
    setNoExpiry(Boolean(foundType?.noExpiry));
    setLabel('');
    setDocNumber('');
    setIssueDate('');
    setExpiryDate('');
    setNotes('');
    setSelectedFile(null);
    setFileError(null);
    setDateError(null);
    setServerError(null);
    setPastExpiryConfirmOpen(false);
    setDuplicateDocId(null);
  }, [open, defaultDocumentTypeId, documentTypes]);

  const previewUrl = useMemo(() => {
    if (!selectedFile || !selectedFile.type.startsWith('image/')) return null;
    return URL.createObjectURL(selectedFile);
  }, [selectedFile]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEscapeKey(open && !isSubmitting, onClose);

  if (!open) return null;

  const handleFilePicked = (file: File | null) => {
    setFileError(null);
    setServerError(null);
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

  const isExpiryInPast = (): boolean => {
    if (noExpiry || !expiryDate) return false;
    const [y, m, d] = expiryDate.split('-').map(Number);
    const exp = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return exp < today;
  };

  const submitDocument = async (allowDuplicate = false) => {
    setServerError(null);
    setFileError(null);
    setDateError(null);

    if (!documentTypeId) {
      setServerError('Please select a document type.');
      return;
    }

    if (!noExpiry && issueDate && expiryDate && expiryDate < issueDate) {
      setDateError('Expiry date cannot be earlier than issue date.');
      return;
    }

    if (isExpiryInPast() && !pastExpiryConfirmOpen && !allowDuplicate) {
      setPastExpiryConfirmOpen(true);
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await createDocument({
        section,
        ownerId,
        documentTypeId,
        label: label.trim() || undefined,
        docNumber: docNumber.trim() || undefined,
        issueDate: issueDate || undefined,
        expiryDate: noExpiry ? undefined : expiryDate || undefined,
        noExpiry,
        notes: notes.trim() || undefined,
        allowDuplicate,
        file: selectedFile,
      });
      setPastExpiryConfirmOpen(false);
      onSaved(saved);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'DUPLICATE_FILE') {
          const existingId =
            err.fieldErrors.find((f) => f.field === 'existingDocumentId')?.message ?? null;
          setDuplicateDocId(existingId);
        } else if (err.code === 'FILE_TOO_LARGE' || err.code === 'FILE_TYPE_NOT_ALLOWED') {
          setFileError(err.message);
        } else if (err.code === 'DATE_RANGE_INVALID') {
          setDateError(err.message);
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError('Failed to save document. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const issueEcho = formatDateInWords(issueDate, 'Issued');
  const expiryEcho = noExpiry ? null : formatDateInWords(expiryDate, 'Expires');
  const selectedDocType = documentTypes.find((dt) => dt.id === documentTypeId);
  const fieldHints = getDocumentFieldHints(selectedDocType?.name);

  return (
    <div
      className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-document-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-[12px] border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#1F4E79]">
              {section} • {ownerLabel}
            </span>
            <h2 id="add-document-title" className="text-xl font-semibold text-slate-900 mt-0.5">
              Add Document
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-[8px] bg-slate-100" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'upload'}
              onClick={() => setMode('upload')}
              className={cn(
                'min-h-[44px] rounded-[6px] text-sm font-semibold transition-colors',
                mode === 'upload' ? 'bg-white text-[#1F4E79] shadow-sm' : 'text-slate-600',
              )}
            >
              Upload file
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'manual'}
              onClick={() => setMode('manual')}
              className={cn(
                'min-h-[44px] rounded-[6px] text-sm font-semibold transition-colors',
                mode === 'manual' ? 'bg-white text-[#1F4E79] shadow-sm' : 'text-slate-600',
              )}
            >
              Enter manually
            </button>
          </div>

          {serverError && (
            <div className="p-3 rounded-[8px] bg-red-50 border border-red-200 text-sm text-[#B91C1C] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          {/* Document Type */}
          <div>
            <label htmlFor="docTypeId" className="block text-sm font-medium text-slate-800 mb-1.5">
              Document Type <span className="text-[#B91C1C]">*</span>
            </label>
            <select
              id="docTypeId"
              value={documentTypeId}
              onChange={(e) => {
                setDocumentTypeId(e.target.value);
                const found = documentTypes.find((dt) => dt.id === e.target.value);
                if (found?.noExpiry) setNoExpiry(true);
              }}
              className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 bg-white text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              {documentTypes.map((dt) => (
                <option key={dt.id} value={dt.id}>
                  {dt.name}
                </option>
              ))}
            </select>
          </div>

          {/* Upload Area */}
          {mode === 'upload' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-800">Upload Copy</span>
                <span className="text-xs text-slate-500">PDF, JPG, PNG up to 10 MB</span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const dropped = e.dataTransfer.files?.[0] ?? null;
                  handleFilePicked(dropped);
                }}
                className={cn(
                  'rounded-[8px] border-2 border-dashed p-6 text-center transition-colors',
                  isDragging
                    ? 'border-[#0F766E] bg-teal-50/40'
                    : 'border-slate-300 bg-[#F7F8FA]',
                )}
              >
                <div className="w-11 h-11 rounded-full bg-teal-50 text-[#0F766E] flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="text-sm text-slate-700 font-medium hidden sm:block">
                  Drag and drop document here, or{' '}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[#1F4E79] font-semibold underline"
                  >
                    browse files
                  </button>
                </p>
                <div className="sm:hidden space-y-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="w-full min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Take photo or choose file</span>
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  aria-label="Upload document file"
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
                <div className="p-3 rounded-[8px] border border-slate-200 bg-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Selected preview"
                        className="w-12 h-12 rounded-[6px] object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-[6px] bg-red-50 text-[#B91C1C] flex items-center justify-center shrink-0">
                        <FileText className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-slate-500">{formatFileSize(selectedFile.size)}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    aria-label="Remove file"
                    className="min-h-[44px] px-3 rounded-[8px] text-sm font-medium text-[#B91C1C] hover:bg-red-50 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Remove</span>
                  </button>
                </div>
              )}

              {fileError && (
                <p className="text-sm text-[#B91C1C] flex items-center gap-1.5" role="alert">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{fileError}</span>
                </p>
              )}
            </div>
          )}

          {/* Optional Label & Document Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="docNumber" className="block text-sm font-medium text-slate-800 mb-1.5">
                {fieldHints.numberLabel}
              </label>
              <input
                id="docNumber"
                type="text"
                autoComplete="off"
                placeholder={fieldHints.numberPlaceholder}
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div>
              <label htmlFor="docLabel" className="block text-sm font-medium text-slate-800 mb-1.5">
                Label (Optional)
              </label>
              <input
                id="docLabel"
                type="text"
                autoComplete="off"
                placeholder={fieldHints.labelPlaceholder}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="issueDate" className="block text-sm font-medium text-slate-800 mb-1.5">
                Issue Date
              </label>
              <input
                id="issueDate"
                type="date"
                value={issueDate}
                onChange={(e) => {
                  setIssueDate(e.target.value);
                  setDateError(null);
                }}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
              {issueEcho && <p className="mt-1 text-xs text-slate-600">{issueEcho}</p>}
            </div>

            <div>
              <label htmlFor="expiryDate" className="block text-sm font-medium text-slate-800 mb-1.5">
                Expiry Date
              </label>
              <input
                id="expiryDate"
                type="date"
                disabled={noExpiry}
                value={noExpiry ? '' : expiryDate}
                onChange={(e) => {
                  setExpiryDate(e.target.value);
                  setDateError(null);
                  setPastExpiryConfirmOpen(false);
                }}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
              {expiryEcho && <p className="mt-1 text-xs text-[#0F766E] font-medium">{expiryEcho}</p>}
            </div>
          </div>

          {dateError && (
            <p className="text-sm text-[#B91C1C] flex items-center gap-1.5" role="alert">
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
                setPastExpiryConfirmOpen(false);
              }}
              className="w-4 h-4 rounded border-slate-300 text-[#1F4E79] focus:ring-[#0F766E]"
            />
            <span className="text-sm font-medium text-slate-800">
              No expiry (permanent document — never alerts)
            </span>
          </label>

          {/* Past Expiry Confirmation Banner */}
          {pastExpiryConfirmOpen && (
            <div className="p-4 rounded-[8px] bg-amber-50 border border-amber-200 space-y-2">
              <div className="flex items-center gap-2 text-[#B45309] font-semibold text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Expiry date is in the past. Save anyway?</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => submitDocument(false)}
                  disabled={isSubmitting}
                  className="min-h-[40px] px-3 rounded-[8px] bg-[#B45309] text-white text-sm font-semibold hover:bg-amber-800"
                >
                  Save anyway
                </button>
                <button
                  type="button"
                  onClick={() => setPastExpiryConfirmOpen(false)}
                  className="min-h-[40px] px-3 rounded-[8px] border border-amber-300 text-amber-900 text-sm font-medium"
                >
                  Change date
                </button>
              </div>
            </div>
          )}

          {/* Duplicate File Dialog */}
          {duplicateDocId && (
            <div
              className="p-4 rounded-[8px] bg-amber-50 border border-amber-200 space-y-2"
              role="alertdialog"
            >
              <p className="text-sm font-semibold text-slate-900">
                This file is already uploaded. Link to the existing version or cancel.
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
                  onClick={() => {
                    setDuplicateDocId(null);
                    void submitDocument(true);
                  }}
                  className="min-h-[40px] px-3 rounded-[8px] border border-slate-300 bg-white text-slate-800 text-sm font-medium"
                >
                  Upload anyway
                </button>
                <button
                  type="button"
                  onClick={() => setDuplicateDocId(null)}
                  className="min-h-[40px] px-3 rounded-[8px] text-slate-600 text-sm font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="docNotes" className="block text-sm font-medium text-slate-800 mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              id="docNotes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={fieldHints.notesPlaceholder}
              className="w-full p-3 rounded-[8px] border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-3 bg-slate-50/70 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => submitDocument(false)}
            className="min-h-[44px] px-5 rounded-[8px] bg-[#1F4E79] text-white font-semibold hover:bg-[#184066] disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : 'Save document'}
          </button>
        </div>
      </div>
    </div>
  );
}
