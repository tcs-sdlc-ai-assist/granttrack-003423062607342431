export interface GrantCycle {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  eligibility_criteria: Record<string, unknown>;
  form_schema: Record<string, unknown>;
  scoring_rubric: Record<string, unknown>;
  budget_template: Record<string, unknown>;
  attachment_rules: Record<string, unknown>;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export type GrantCycleCreate = Omit<GrantCycle, 'id' | 'created_by' | 'created_at' | 'updated_at'>;

export type GrantCycleUpdate = Partial<GrantCycleCreate>;
