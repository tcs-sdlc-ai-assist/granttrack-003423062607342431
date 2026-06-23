import { apiGet, apiPost } from './client';
import type { AwardDecision, AwardDecisionRequest } from '@/types/award';

export async function recordDecision(data: AwardDecisionRequest): Promise<AwardDecision> {
  return apiPost<AwardDecision>('/api/v1/awards/decisions', data);
}

export async function getDecisionHistory(applicationId: string): Promise<AwardDecision[]> {
  return apiGet<AwardDecision[]>(`/api/v1/awards/decisions/${applicationId}`);
}
