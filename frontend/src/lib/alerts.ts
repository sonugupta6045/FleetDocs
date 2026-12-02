import { apiRequest } from './api';
import type { PageResponse } from './pagination';
import type { OwnerCategory } from './documents';

export interface NotificationDto {
  id: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPageDto {
  items: NotificationDto[];
  unreadCount: number;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface AlertDto {
  id: string;
  documentId: string;
  section: OwnerCategory;
  ownerId: string;
  recordLabel: string;
  documentName: string;
  triggerType: string;
  channel: string;
  status: 'PENDING' | 'SENT' | 'FAILED' | 'CANCELLED';
  recipientName: string;
  recipientEmail: string;
  scheduledFor: string;
  sentAt: string | null;
  retryCount: number;
  errorMessage: string | null;
  createdAt: string;
}

export interface SchedulerRunDto {
  id: string;
  jobName: string;
  startedAt: string;
  finishedAt: string | null;
  status: string;
  alertsCreated: number;
  emailsSent: number;
  errorMessage: string | null;
}

export function listNotifications(page = 0, size = 20): Promise<NotificationPageDto> {
  return apiRequest<NotificationPageDto>(`/api/v1/notifications?page=${page}&size=${size}`);
}

export function markAllNotificationsRead(): Promise<void> {
  return apiRequest<void>('/api/v1/notifications/read-all', { method: 'POST' });
}

export function markNotificationRead(id: string): Promise<NotificationDto> {
  return apiRequest<NotificationDto>(`/api/v1/notifications/${id}/read`, { method: 'POST' });
}

export interface AlertListParams {
  tab?: 'upcoming' | 'history';
  section?: string;
  status?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  size?: number;
}

export function listAlerts(params: AlertListParams): Promise<PageResponse<AlertDto>> {
  const qs = new URLSearchParams();
  if (params.tab) qs.set('tab', params.tab);
  if (params.section) qs.set('section', params.section);
  if (params.status) qs.set('status', params.status);
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  if (params.search) qs.set('search', params.search);
  qs.set('page', String(params.page ?? 0));
  qs.set('size', String(params.size ?? 10));
  return apiRequest<PageResponse<AlertDto>>(`/api/v1/alerts?${qs.toString()}`);
}

export function getLastSchedulerRun(): Promise<SchedulerRunDto | null> {
  return apiRequest<SchedulerRunDto | null>('/api/v1/scheduler/last-run');
}

export function triggerSchedulerRun(): Promise<SchedulerRunDto> {
  return apiRequest<SchedulerRunDto>('/api/v1/scheduler/run', { method: 'POST' });
}
