import { apiRequest } from './api';
import type { OwnerDocumentSummary } from './documents';
import type { PageResponse } from './pagination';

export type CapacityUnit = 'TONS' | 'KG';

export interface VehicleDto {
  id: string;
  vehicleNumber: string;
  displayNumber: string;
  vehicleType: string;
  capacityTons: number | null;
  makeModel: string | null;
  year: number | null;
  isActive: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  documentSummary?: OwnerDocumentSummary | null;
}

export interface VehiclePayload {
  vehicleNumber: string;
  vehicleType: string;
  capacity?: number | null;
  capacityUnit?: CapacityUnit;
  makeModel?: string | null;
  year?: number | null;
  isActive?: boolean;
}

export interface VehicleListParams {
  search?: string;
  status?: string;
  type?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: string;
}

export function listVehicles(params: VehicleListParams): Promise<PageResponse<VehicleDto>> {
  const qs = new URLSearchParams();
  if (params.search) qs.set('search', params.search);
  if (params.status) qs.set('status', params.status);
  if (params.type) qs.set('type', params.type);
  qs.set('page', String(params.page ?? 0));
  qs.set('size', String(params.size ?? 10));
  if (params.sortBy) qs.set('sortBy', params.sortBy);
  if (params.sortDir) qs.set('sortDir', params.sortDir);
  return apiRequest<PageResponse<VehicleDto>>(`/api/v1/vehicles?${qs.toString()}`);
}

export function getVehicle(id: string): Promise<VehicleDto> {
  return apiRequest<VehicleDto>(`/api/v1/vehicles/${id}`);
}

export function createVehicle(payload: VehiclePayload): Promise<VehicleDto> {
  return apiRequest<VehicleDto>('/api/v1/vehicles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateVehicle(id: string, payload: VehiclePayload): Promise<VehicleDto> {
  return apiRequest<VehicleDto>(`/api/v1/vehicles/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteVehicle(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/vehicles/${id}`, { method: 'DELETE' });
}

export function restoreVehicle(id: string): Promise<VehicleDto> {
  return apiRequest<VehicleDto>(`/api/v1/vehicles/${id}/restore`, { method: 'POST' });
}
