import { apiGet, apiPost } from './client';
import type {
  Application,
  ApplicationDraftCreate,
  ApplicationSubmitRequest,
} from '@/types/application';
import type { PaginatedResponse } from '@/types/common';

export async function saveDraft(data: ApplicationDraftCreate): Promise<Application> {
  return apiPost<Application>('/api/v1/applications/draft', data);
}

export async function getDraft(cycleId: string): Promise<Application> {
  return apiGet<Application>(`/api/v1/applications/draft/${cycleId}`);
}

export async function submitApplication(data: ApplicationSubmitRequest): Promise<Application> {
  return apiPost<Application>('/api/v1/applications/submit', data);
}

export async function getApplication(id: string): Promise<Application> {
  return apiGet<Application>(`/api/v1/applications/${id}`);
}

export async function listApplications(
  cycleId?: string,
  page?: number,
): Promise<PaginatedResponse<Application>> {
  return apiGet<PaginatedResponse<Application>>('/api/v1/applications', {
    params: { cycle_id: cycleId, page },
  });
}
