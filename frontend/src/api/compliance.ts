import { apiGet, apiPost, apiPut } from './client';
import type {
  Deliverable,
  DeliverableSubmitRequest,
  ComplianceStatus,
} from '@/types/compliance';

export async function submitDeliverable(data: DeliverableSubmitRequest): Promise<Deliverable> {
  return apiPost<Deliverable>('/api/v1/compliance/deliverables', data);
}

export async function approveDeliverable(
  id: string,
  data: { status: string },
): Promise<Deliverable> {
  return apiPut<Deliverable>(`/api/v1/compliance/deliverables/${id}/approve`, data);
}

export async function getDeliverables(granteeId: string): Promise<Deliverable[]> {
  return apiGet<Deliverable[]>(`/api/v1/compliance/deliverables?grantee_id=${encodeURIComponent(granteeId)}`);
}

export async function getComplianceStatus(granteeId: string): Promise<ComplianceStatus> {
  return apiGet<ComplianceStatus>(`/api/v1/compliance/status/${granteeId}`);
}
