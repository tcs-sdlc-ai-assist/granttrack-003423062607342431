import { apiGet, apiPost } from './client';
import type {
  ReviewerAssignment,
  ReviewerAssignRequest,
  ConflictDisclosure,
  ConflictDisclosureRequest,
} from '@/types/reviewer';
import type { Application } from '@/types/application';

export async function assignReviewers(
  data: ReviewerAssignRequest,
): Promise<ReviewerAssignment[]> {
  return apiPost<ReviewerAssignment[]>('/api/v1/reviewers/assign', data);
}

export async function discloseConflict(
  data: ConflictDisclosureRequest,
): Promise<ConflictDisclosure> {
  return apiPost<ConflictDisclosure>('/api/v1/reviewers/conflicts', data);
}

export async function getAccessibleApplications(): Promise<Application[]> {
  return apiGet<Application[]>('/api/v1/reviewers/accessible-applications');
}
