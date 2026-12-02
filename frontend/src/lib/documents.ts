import { apiRequest } from './api';

export type OwnerCategory = 'VEHICLE' | 'DRIVER' | 'COMPANY';
export type DocumentStatus = 'MISSING' | 'MISSING_DATE' | 'VALID' | 'EXPIRING' | 'EXPIRED';

export interface OwnerDocumentSummary {
  uploadedMandatoryCount: number;
  totalMandatoryCount: number;
  uploadedTotalCount: number;
  totalActiveTypesCount: number;
  expiredCount: number;
  expiringCount: number;
  missingMandatoryCount: number;
  overallStatus: DocumentStatus;
}

export interface DocumentTypeDto {
  id: string;
  name: string;
  ownerCategory: OwnerCategory;
  noExpiry: boolean;
  isMandatory?: boolean;
  reminderDays: number[];
  isActive: boolean;
  isSystem: boolean;
}

export interface DocumentVersionDto {
  id: string;
  versionNumber: number;
  docNumber: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  hasFile: boolean;
  fileName: string | null;
  contentType: string | null;
  fileSizeBytes: number | null;
  sha256Hash: string | null;
  isCurrent: boolean;
  notes: string | null;
  createdBy: string | null;
  uploadedByName?: string | null;
  createdAt: string;
  supersededAt?: string | null;
  renewalGapDays?: number | null;
  statusAtTime?: DocumentStatus | null;
}

export interface DocumentDto {
  id: string;
  section: OwnerCategory;
  ownerId: string;
  ownerLabel: string;
  documentTypeId: string;
  documentTypeName: string;
  label: string | null;
  noExpiry: boolean;
  status: DocumentStatus;
  daysLeft: number | null;
  pastExpiryWarning: boolean;
  currentVersion: DocumentVersionDto | null;
  versions: DocumentVersionDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateDocumentInput {
  section: OwnerCategory;
  ownerId: string;
  documentTypeId: string;
  label?: string;
  docNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  noExpiry?: boolean;
  notes?: string;
  allowDuplicate?: boolean;
  file?: File | null;
}

export function listDocumentTypes(section: OwnerCategory): Promise<DocumentTypeDto[]> {
  return apiRequest<DocumentTypeDto[]>(`/api/v1/document-types?section=${section}`);
}

export function listDocumentsByOwner(
  section: OwnerCategory,
  ownerId: string,
): Promise<DocumentDto[]> {
  return apiRequest<DocumentDto[]>(
    `/api/v1/documents?section=${section}&ownerId=${encodeURIComponent(ownerId)}`,
  );
}

export function getDocument(id: string): Promise<DocumentDto> {
  return apiRequest<DocumentDto>(`/api/v1/documents/${id}`);
}

export function createDocument(input: CreateDocumentInput): Promise<DocumentDto> {
  if (input.file) {
    const formData = new FormData();
    formData.append('section', input.section);
    formData.append('ownerId', input.ownerId);
    formData.append('documentTypeId', input.documentTypeId);
    if (input.label) formData.append('label', input.label);
    if (input.docNumber) formData.append('docNumber', input.docNumber);
    if (input.issueDate) formData.append('issueDate', input.issueDate);
    if (input.expiryDate) formData.append('expiryDate', input.expiryDate);
    formData.append('noExpiry', String(Boolean(input.noExpiry)));
    if (input.notes) formData.append('notes', input.notes);
    formData.append('allowDuplicate', String(Boolean(input.allowDuplicate)));
    formData.append('file', input.file);

    return apiRequest<DocumentDto>('/api/v1/documents', {
      method: 'POST',
      body: formData,
    });
  }

  return apiRequest<DocumentDto>('/api/v1/documents', {
    method: 'POST',
    body: JSON.stringify({
      section: input.section,
      ownerId: input.ownerId,
      documentTypeId: input.documentTypeId,
      label: input.label || null,
      docNumber: input.docNumber || null,
      issueDate: input.issueDate || null,
      expiryDate: input.expiryDate || null,
      noExpiry: Boolean(input.noExpiry),
      notes: input.notes || null,
      allowDuplicate: Boolean(input.allowDuplicate),
    }),
  });
}

export interface RenewDocumentInput {
  docNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  noExpiry?: boolean;
  notes?: string;
  allowDuplicate?: boolean;
  file?: File | null;
}

export function listDocumentVersions(documentId: string): Promise<DocumentVersionDto[]> {
  return apiRequest<DocumentVersionDto[]>(`/api/v1/documents/${documentId}/versions`);
}

export function renewDocument(
  documentId: string,
  input: RenewDocumentInput,
): Promise<DocumentDto> {
  if (input.file) {
    const formData = new FormData();
    if (input.docNumber) formData.append('docNumber', input.docNumber);
    if (input.issueDate) formData.append('issueDate', input.issueDate);
    if (input.expiryDate) formData.append('expiryDate', input.expiryDate);
    if (typeof input.noExpiry === 'boolean') formData.append('noExpiry', String(input.noExpiry));
    if (input.notes) formData.append('notes', input.notes);
    formData.append('allowDuplicate', String(Boolean(input.allowDuplicate)));
    formData.append('file', input.file);
    return apiRequest<DocumentDto>(`/api/v1/documents/${documentId}/renewals`, {
      method: 'POST',
      body: formData,
    });
  }

  return apiRequest<DocumentDto>(`/api/v1/documents/${documentId}/renewals`, {
    method: 'POST',
    body: JSON.stringify({
      docNumber: input.docNumber || null,
      issueDate: input.issueDate || null,
      expiryDate: input.expiryDate || null,
      noExpiry: typeof input.noExpiry === 'boolean' ? input.noExpiry : null,
      notes: input.notes || null,
      allowDuplicate: Boolean(input.allowDuplicate),
    }),
  });
}

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export function getDocumentFileUrl(
  documentId: string,
  versionId: string,
  download = false,
): string {
  const qs = download ? '?download=true' : '';
  return `${API_BASE_URL}/api/v1/documents/${documentId}/versions/${versionId}/file${qs}`;
}

export interface DocumentFieldHints {
  numberLabel: string;
  renewNumberLabel: string;
  numberPlaceholder: string;
  labelPlaceholder: string;
  notesPlaceholder: string;
}

const DOCUMENT_HINT_RULES: Array<{
  keywords: string[];
  hints: DocumentFieldHints;
}> = [
  {
    keywords: ['aadhaar', 'aadhar'],
    hints: {
      numberLabel: 'Aadhaar Number',
      renewNumberLabel: 'Aadhaar Number',
      numberPlaceholder: 'e.g. 1234 5678 9012',
      labelPlaceholder: 'e.g. Front & Back Copy',
      notesPlaceholder: 'Masked / full Aadhaar copy or remarks...',
    },
  },
  {
    keywords: ['pan'],
    hints: {
      numberLabel: 'PAN Number',
      renewNumberLabel: 'PAN Number',
      numberPlaceholder: 'e.g. ABCDE1234F',
      labelPlaceholder: 'e.g. Income Tax PAN Card',
      notesPlaceholder: 'Income Tax PAN details or remarks...',
    },
  },
  {
    keywords: ['medical'],
    hints: {
      numberLabel: 'Medical Certificate Number',
      renewNumberLabel: 'Medical Certificate Number',
      numberPlaceholder: 'e.g. MED-2026-0045',
      labelPlaceholder: 'e.g. Annual Health Check',
      notesPlaceholder: 'Doctor / clinic name or remarks...',
    },
  },
  {
    keywords: ['driving', 'dl'],
    hints: {
      numberLabel: 'Driving Licence Number',
      renewNumberLabel: 'Driving Licence Number',
      numberPlaceholder: 'e.g. MH12 20180045123',
      labelPlaceholder: 'e.g. LMV-TR / HGV',
      notesPlaceholder: 'RTO office, licence class (LMV-TR / HGV), or remarks...',
    },
  },
  {
    keywords: ['gst'],
    hints: {
      numberLabel: 'GSTIN',
      renewNumberLabel: 'GSTIN',
      numberPlaceholder: 'e.g. 27AABCS1234A1Z5',
      labelPlaceholder: 'e.g. Form REG-06',
      notesPlaceholder: 'State jurisdiction, Form REG-06, or remarks...',
    },
  },
  {
    keywords: ['transport'],
    hints: {
      numberLabel: 'Transport Licence Number',
      renewNumberLabel: 'Transport Licence Number',
      numberPlaceholder: 'e.g. TL-MH-2026-0142',
      labelPlaceholder: 'e.g. State Goods Carrier Licence',
      notesPlaceholder: 'Issuing authority, licence category, or remarks...',
    },
  },
  {
    keywords: ['insurance'],
    hints: {
      numberLabel: 'Policy Number',
      renewNumberLabel: 'New Policy Number',
      numberPlaceholder: 'e.g. OG-24-1902-00045',
      labelPlaceholder: 'e.g. Comprehensive 2026',
      notesPlaceholder: 'Insurer name, policy type, or remarks...',
    },
  },
  {
    keywords: ['puc'],
    hints: {
      numberLabel: 'PUC Certificate Number',
      renewNumberLabel: 'New PUC Certificate Number',
      numberPlaceholder: 'e.g. PUC-2026-0192',
      labelPlaceholder: 'e.g. BS-VI Emission',
      notesPlaceholder: 'Testing centre name, emission reading, or remarks...',
    },
  },
  {
    keywords: ['fitness'],
    hints: {
      numberLabel: 'Fitness Certificate Number',
      renewNumberLabel: 'Fitness Certificate Number',
      numberPlaceholder: 'e.g. FC-2026-9981',
      labelPlaceholder: 'e.g. Form 38',
      notesPlaceholder: 'RTO inspection centre, Form 38, or remarks...',
    },
  },
  {
    keywords: ['permit'],
    hints: {
      numberLabel: 'Permit Number',
      renewNumberLabel: 'Permit Number',
      numberPlaceholder: 'e.g. NP-2026-4812',
      labelPlaceholder: 'e.g. National Permit',
      notesPlaceholder: 'State / National Permit authority or remarks...',
    },
  },
  {
    keywords: ['road tax', 'tax'],
    hints: {
      numberLabel: 'Tax Receipt Number',
      renewNumberLabel: 'New Tax Receipt Number',
      numberPlaceholder: 'e.g. MH-TAX-2026-0045',
      labelPlaceholder: 'e.g. Annual / Quarterly Tax',
      notesPlaceholder: 'RTO tax receipt ref, quarterly/annual/lifetime...',
    },
  },
  {
    keywords: ['registration', 'rc'],
    hints: {
      numberLabel: 'RC Number',
      renewNumberLabel: 'RC Number',
      numberPlaceholder: 'e.g. MH12AB1234',
      labelPlaceholder: 'e.g. Smart Card Copy',
      notesPlaceholder: 'RTO office, hypothecation, or remarks...',
    },
  },
];

const DEFAULT_DOCUMENT_HINTS: DocumentFieldHints = {
  numberLabel: 'Document Number',
  renewNumberLabel: 'Document Number',
  numberPlaceholder: 'e.g. DOC-2026-001',
  labelPlaceholder: 'e.g. Reference label',
  notesPlaceholder: 'Issuing authority, receipt reference, or remarks...',
};

export function getDocumentFieldHints(docTypeName?: string): DocumentFieldHints {
  const lower = (docTypeName ?? '').toLowerCase();
  const matched = DOCUMENT_HINT_RULES.find((rule) =>
    rule.keywords.some((kw) => lower.includes(kw)),
  );
  return matched?.hints ?? DEFAULT_DOCUMENT_HINTS;
}
