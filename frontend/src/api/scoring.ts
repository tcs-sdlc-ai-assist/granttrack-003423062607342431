import { apiGet, apiPost } from './client';
import type { ScoreSubmit, ScoreHistory, ScoreTotals } from '@/types/scoring';

export async function submitScore(data: ScoreSubmit): Promise<ScoreHistory> {
  return apiPost<ScoreHistory>('/api/v1/scoring/submit', data);
}

export async function getTotals(applicationId: string): Promise<ScoreTotals> {
  return apiGet<ScoreTotals>(`/api/v1/scoring/totals/${applicationId}`);
}
