import { apiRequest } from './api';
import type { DocumentTypeDto, OwnerCategory } from './documents';
import type { PageResponse } from './pagination';

export interface AdminDocumentTypeDto extends DocumentTypeDto {
  isMandatory: boolean;
  usageCount: number;
}

export interface DocumentTypeSettingsPayload {
  name: string;
  ownerCategory: OwnerCategory;
  noExpiry: boolean;
  isMandatory: boolean;
  reminderDays: number[];
  isActive: boolean;
}

export interface AlertScheduleDto {
  defaultReminderDays: number[];
  dailySummaryTime: string;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  updatedAt: string;
}

export interface AdminUserDto {
  id: string;
  fullName: string;
  email: string;
  role: 'ADMIN' | 'USER';
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuditLogDto {
  id: string;
  actorUserId: string | null;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeJson: string | null;
  afterJson: string | null;
  createdAt: string;
}

export function listAdminDocumentTypes(): Promise<AdminDocumentTypeDto[]> {
  return apiRequest<AdminDocumentTypeDto[]>('/api/v1/settings/document-types');
}

export function createAdminDocumentType(
  payload: DocumentTypeSettingsPayload,
): Promise<AdminDocumentTypeDto> {
  return apiRequest<AdminDocumentTypeDto>('/api/v1/settings/document-types', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAdminDocumentType(
  id: string,
  payload: DocumentTypeSettingsPayload,
): Promise<AdminDocumentTypeDto> {
  return apiRequest<AdminDocumentTypeDto>(`/api/v1/settings/document-types/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteAdminDocumentType(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/settings/document-types/${id}`, { method: 'DELETE' });
}

export function getAlertSchedule(): Promise<AlertScheduleDto> {
  return apiRequest<AlertScheduleDto>('/api/v1/settings/alert-schedule');
}

export function updateAlertSchedule(
  payload: Omit<AlertScheduleDto, 'updatedAt'>,
): Promise<AlertScheduleDto> {
  return apiRequest<AlertScheduleDto>('/api/v1/settings/alert-schedule', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function listAdminUsers(): Promise<AdminUserDto[]> {
  return apiRequest<AdminUserDto[]>('/api/v1/settings/users');
}

export function inviteUser(payload: {
  fullName: string;
  email: string;
  role: 'ADMIN' | 'USER';
}): Promise<{ user: AdminUserDto; expiresAt: string }> {
  return apiRequest<{ user: AdminUserDto; expiresAt: string }>('/api/v1/settings/users/invite', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateUserRole(id: string, role: 'ADMIN' | 'USER'): Promise<AdminUserDto> {
  return apiRequest<AdminUserDto>(`/api/v1/settings/users/${id}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
}

export function updateUserStatus(id: string, isActive: boolean): Promise<AdminUserDto> {
  return apiRequest<AdminUserDto>(`/api/v1/settings/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
}

export function acceptInvite(token: string, password: string): Promise<AdminUserDto> {
  return apiRequest<AdminUserDto>('/api/v1/auth/accept-invite', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  });
}

export function listAuditLogs(params: {
  from?: string;
  to?: string;
  action?: string;
  entityType?: string;
  page?: number;
  size?: number;
}): Promise<PageResponse<AuditLogDto>> {
  const qs = new URLSearchParams();
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  if (params.action) qs.set('action', params.action);
  if (params.entityType) qs.set('entityType', params.entityType);
  qs.set('page', String(params.page ?? 0));
  qs.set('size', String(params.size ?? 20));
  return apiRequest<PageResponse<AuditLogDto>>(`/api/v1/settings/audit-logs?${qs.toString()}`);
}
