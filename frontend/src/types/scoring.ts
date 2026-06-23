export interface ScoreSubmit {
  application_id: string;
  scores: Record<string, number>;
  comments?: string;
}

export interface ScoreHistory {
  [key: string]: unknown;
  id: string;
  application_id: string;
  reviewer_id: string;
  scores: Record<string, number>;
  total: number;
  comments: string | null;
  submitted_at: string;
}

export interface ScoreTotals {
  application_id: string;
  total: number;
  variance: number;
  reviewer_count: number;
  scores: ScoreHistory[];
}
