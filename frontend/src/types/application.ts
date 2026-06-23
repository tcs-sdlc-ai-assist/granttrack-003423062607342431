export type ApplicationStatus = 'draft' | 'submitted';

export interface Application {
  id: string;
  applicant_id: string;
  cycle_id: string;
  application_data: Record<string, unknown>;
  attachments: Record<string, unknown> | null;
  status: ApplicationStatus;
  version: number;
  submitted_at: string | null;
  confirmation_receipt: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationDraftCreate {
  applicant_id: string;
  cycle_id: string;
  application_data: Record<string, unknown>;
  attachments?: Record<string, unknown>;
}

export interface ApplicationSubmitRequest {
  application_id: string;
}

export interface ApplicationVersion {
  id: string;
  application_id: string;
  version: number;
  application_data: Record<string, unknown>;
  attachments: Record<string, unknown> | null;
  submitted_at: string | null;
  created_at: string;
}
