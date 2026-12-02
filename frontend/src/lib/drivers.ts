import { apiRequest } from './api';
import type { OwnerDocumentSummary } from './documents';
import type { PageResponse } from './pagination';

export interface DriverDto {
  id: string;
  fullName: string;
  phone: string | null;
  displayPhone: string | null;
  licenseNumber: string | null;
  address: string | null;
  isActive: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  documentSummary?: OwnerDocumentSummary | null;
}

export interface DriverPayload {
  fullName: string;
  phone: string;
  licenseNumber?: string | null;
  address?: string | null;
  isActive?: boolean;
}

export interface DriverListParams {
  search?: string;
  status?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: string;
}

export function listDrivers(params: DriverListParams): Promise<PageResponse<DriverDto>> {
  const qs = new URLSearchParams();
  if (params.search) qs.set('search', params.search);
  if (params.status) qs.set('status', params.status);
  qs.set('page', String(params.page ?? 0));
  qs.set('size', String(params.size ?? 10));
  if (params.sortBy) qs.set('sortBy', params.sortBy);
  if (params.sortDir) qs.set('sortDir', params.sortDir);
  return apiRequest<PageResponse<DriverDto>>(`/api/v1/drivers?${qs.toString()}`);
}

export function getDriver(id: string): Promise<DriverDto> {
  return apiRequest<DriverDto>(`/api/v1/drivers/${id}`);
}

export function createDriver(payload: DriverPayload): Promise<DriverDto> {
  return apiRequest<DriverDto>('/api/v1/drivers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateDriver(id: string, payload: DriverPayload): Promise<DriverDto> {
  return apiRequest<DriverDto>(`/api/v1/drivers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteDriver(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/drivers/${id}`, { method: 'DELETE' });
}

export function restoreDriver(id: string): Promise<DriverDto> {
  return apiRequest<DriverDto>(`/api/v1/drivers/${id}/restore`, { method: 'POST' });
}
