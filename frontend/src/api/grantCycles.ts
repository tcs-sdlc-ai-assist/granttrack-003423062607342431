import { apiGet, apiPost, apiPut } from './client';
import type { GrantCycle, GrantCycleCreate, GrantCycleUpdate } from '@/types/grantCycle';
import type { PaginatedResponse } from '@/types/common';

export async function createCycle(data: GrantCycleCreate): Promise<GrantCycle> {
  return apiPost<GrantCycle>('/api/v1/grant-cycles', data);
}

export async function updateCycle(id: string, data: GrantCycleUpdate): Promise<GrantCycle> {
  return apiPut<GrantCycle>(`/api/v1/grant-cycles/${id}`, data);
}

export async function getCycle(id: string): Promise<GrantCycle> {
  return apiGet<GrantCycle>(`/api/v1/grant-cycles/${id}`);
}

export async function listCycles(
  page?: number,
  pageSize?: number,
): Promise<PaginatedResponse<GrantCycle>> {
  return apiGet<PaginatedResponse<GrantCycle>>('/api/v1/grant-cycles', {
    params: { page, page_size: pageSize },
  });
}
