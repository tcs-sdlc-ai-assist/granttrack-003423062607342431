export type AwardDecisionStatus = 'awarded' | 'rejected' | 'pending';

export interface AwardDecision {
  [key: string]: unknown;
  id: string;
  application_id: string;
  decision: AwardDecisionStatus;
  amount: number | null;
  decided_by: string;
  decided_at: string;
}

export interface AwardDecisionRequest {
  application_id: string;
  decision: AwardDecisionStatus;
  amount?: number;
}
