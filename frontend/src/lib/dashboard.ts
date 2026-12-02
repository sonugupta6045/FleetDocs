import { apiRequest } from './api';
import type { DocumentStatus, OwnerCategory } from './documents';

export interface AttentionItem {
  documentId: string | null;
  section: OwnerCategory;
  ownerId: string;
  ownerLabel: string;
  ownerSubLabel: string;
  documentTypeId: string;
  documentTypeName: string;
  status: DocumentStatus;
  daysLeft: number | null;
  expiryDate: string | null;
}

export interface DashboardDto {
  expiredCount: number;
  expiringCount: number;
  missingCount: number;
  validCount: number;
  totalCount: number;
  needsAttention: AttentionItem[];
}

export interface ActivityItemDto {
  id: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export function getDashboard(section = 'ALL'): Promise<DashboardDto> {
  return apiRequest<DashboardDto>(`/api/v1/dashboard?section=${encodeURIComponent(section)}`);
}

export function getRecentActivity(): Promise<ActivityItemDto[]> {
  return apiRequest<ActivityItemDto[]>('/api/v1/activity');
}
