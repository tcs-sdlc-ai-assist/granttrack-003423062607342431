export type DeliverableStatus = 'pending' | 'approved' | 'rejected';

export interface Deliverable {
  id: string;
  grantee_id: string;
  deliverable_type: string;
  description: string;
  attachment_url: string;
  submitted_by: string;
  submitted_at: string;
  status: DeliverableStatus;
}

export interface DeliverableSubmitRequest {
  deliverable_type: string;
  description: string;
  attachment_url: string;
}

export interface ComplianceStatus {
  grantee_id: string;
  total_deliverables: number;
  approved: number;
  pending: number;
  rejected: number;
  is_compliant: boolean;
}
