import { apiRequest } from './api';
import type { OwnerDocumentSummary } from './documents';
import type { PageResponse } from './pagination';

export interface CompanyDto {
  id: string;
  name: string;
  gstNumber: string | null;
  contactName: string | null;
  phone: string | null;
  displayPhone: string | null;
  email: string | null;
  address: string | null;
  isActive: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  documentSummary?: OwnerDocumentSummary | null;
}

export interface CompanyPayload {
  name: string;
  gstNumber: string;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  isActive?: boolean;
}

export interface CompanyListParams {
  search?: string;
  status?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: string;
}

export function listCompanies(params: CompanyListParams): Promise<PageResponse<CompanyDto>> {
  const qs = new URLSearchParams();
  if (params.search) qs.set('search', params.search);
  if (params.status) qs.set('status', params.status);
  qs.set('page', String(params.page ?? 0));
  qs.set('size', String(params.size ?? 10));
  if (params.sortBy) qs.set('sortBy', params.sortBy);
  if (params.sortDir) qs.set('sortDir', params.sortDir);
  return apiRequest<PageResponse<CompanyDto>>(`/api/v1/companies?${qs.toString()}`);
}

export function getCompany(id: string): Promise<CompanyDto> {
  return apiRequest<CompanyDto>(`/api/v1/companies/${id}`);
}

export function createCompany(payload: CompanyPayload): Promise<CompanyDto> {
  return apiRequest<CompanyDto>('/api/v1/companies', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCompany(id: string, payload: CompanyPayload): Promise<CompanyDto> {
  return apiRequest<CompanyDto>(`/api/v1/companies/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteCompany(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/companies/${id}`, { method: 'DELETE' });
}

export function restoreCompany(id: string): Promise<CompanyDto> {
  return apiRequest<CompanyDto>(`/api/v1/companies/${id}/restore`, { method: 'POST' });
}
