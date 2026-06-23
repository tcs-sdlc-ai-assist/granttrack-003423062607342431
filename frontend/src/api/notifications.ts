import { apiGet, apiPost, apiPut } from './client';
import type { Notification, NotificationSendRequest } from '@/types/notification';
import type { PaginatedResponse } from '@/types/common';

export async function sendNotification(data: NotificationSendRequest): Promise<Notification> {
  return apiPost<Notification>('/api/v1/notifications', data);
}

export async function listNotifications(
  page?: number,
): Promise<PaginatedResponse<Notification>> {
  return apiGet<PaginatedResponse<Notification>>('/api/v1/notifications', {
    params: { page },
  });
}

export async function markRead(id: string): Promise<Notification> {
  return apiPut<Notification>(`/api/v1/notifications/${id}/read`);
}
