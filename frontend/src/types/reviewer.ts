export type AssignmentMode = 'manual' | 'rule_based';

export interface ReviewerAssignment {
  id: string;
  cycle_id: string;
  application_id: string;
  reviewer_id: string;
  assignment_mode: AssignmentMode;
  assigned_at: string;
  assigned_by: string;
}

export interface ReviewerAssignRequest {
  cycle_id: string;
  application_ids: string[];
  reviewer_ids: string[];
  assignment_mode: AssignmentMode;
}

export type ConflictDisclosureStatus = 'active' | 'resolved';

export interface ConflictDisclosure {
  id: string;
  reviewer_id: string;
  application_id: string;
  conflict_type: string;
  details: string;
  disclosed_at: string;
  status: ConflictDisclosureStatus;
}

export interface ConflictDisclosureRequest {
  application_id: string;
  conflict_type: string;
  details: string;
}
