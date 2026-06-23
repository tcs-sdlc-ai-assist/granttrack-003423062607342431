import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { FormField } from '@/components/FormField';
import { DataTable } from '@/components/DataTable';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { EmptyState } from '@/components/EmptyState';
import { getAccessibleApplications } from '@/api/reviewers';
import { submitScore, getTotals } from '@/api/scoring';
import { getCycle } from '@/api/grantCycles';
import type { Application } from '@/types/application';
import type { ScoreHistory, ScoreTotals } from '@/types/scoring';
import type { DataTableColumn } from '@/components/DataTable';

const scoreHistoryColumns: DataTableColumn<ScoreHistory>[] = [
  { key: 'reviewer_id', label: 'Reviewer', sortable: true },
  { key: 'total', label: 'Total Score', sortable: true },
  {
    key: 'comments',
    label: 'Comments',
    render: (value) => (value != null ? String(value) : '—'),
  },
  {
    key: 'submitted_at',
    label: 'Submitted',
    sortable: true,
    render: (value) =>
      value ? new Date(String(value)).toLocaleString() : '—',
  },
];

const ScoringForm: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [applications, setApplications] = useState<Application[]>([]);
  const [appsLoading, setAppsLoading] = useState<boolean>(true);
  const [appsError, setAppsError] = useState<string>('');

  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [rubricKeys, setRubricKeys] = useState<string[]>([]);
  const [rubricLoading, setRubricLoading] = useState<boolean>(false);

  const [scores, setScores] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [totals, setTotals] = useState<ScoreTotals | null>(null);
  const [totalsLoading, setTotalsLoading] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    const loadApps = async () => {
      setAppsLoading(true);
      setAppsError('');
      try {
        const data = await getAccessibleApplications();
        if (!cancelled) {
          setApplications(data);
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Failed to load applications';
          setAppsError(message);
        }
      } finally {
        if (!cancelled) {
          setAppsLoading(false);
        }
      }
    };
    loadApps();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadRubric = useCallback(async (app: Application) => {
    setRubricLoading(true);
    try {
      const cycle = await getCycle(app.cycle_id);
      const rubric = cycle.scoring_rubric ?? {};
      const keys = Object.keys(rubric);
      setRubricKeys(keys);
      const initial: Record<string, number> = {};
      for (const key of keys) {
        initial[key] = 0;
      }
      setScores(initial);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load scoring rubric';
      toast.error(message);
      setRubricKeys([]);
      setScores({});
    } finally {
      setRubricLoading(false);
    }
  }, [toast]);

  const loadTotals = useCallback(async (applicationId: string) => {
    setTotalsLoading(true);
    try {
      const data = await getTotals(applicationId);
      setTotals(data);
    } catch {
      setTotals(null);
    } finally {
      setTotalsLoading(false);
    }
  }, []);

  const handleAppChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const appId = e.target.value;
      setSelectedAppId(appId);
      setComments('');
      setTotals(null);

      if (appId) {
        const app = applications.find((a) => a.id === appId);
        if (app) {
          loadRubric(app);
          loadTotals(appId);
        }
      } else {
        setRubricKeys([]);
        setScores({});
      }
    },
    [applications, loadRubric, loadTotals],
  );

  const handleScoreChange = useCallback(
    (key: string) =>
      (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const val = Number(e.target.value);
        setScores((prev) => ({ ...prev, [key]: isNaN(val) ? 0 : val }));
      },
    [],
  );

  const handleCommentsChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setComments(e.target.value);
    },
    [],
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedAppId) {
        toast.error('Please select an application');
        return;
      }
      if (rubricKeys.length > 0 && Object.values(scores).every((v) => v === 0)) {
        toast.warning('All scores are zero — please review before submitting');
      }
      setSubmitting(true);
      try {
        await submitScore({
          application_id: selectedAppId,
          scores,
          comments: comments.trim() || undefined,
        });
        toast.success('Score submitted successfully');
        setComments('');
        const initial: Record<string, number> = {};
        for (const key of rubricKeys) {
          initial[key] = 0;
        }
        setScores(initial);
        loadTotals(selectedAppId);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to submit score';
        toast.error(message);
      } finally {
        setSubmitting(false);
      }
    },
    [selectedAppId, scores, comments, rubricKeys, toast, loadTotals],
  );

  if (!user) {
    return null;
  }

  const appOptions = applications.map((app) => ({
    value: app.id,
    label: `${app.id} — ${app.status}`,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Score Application</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Select an application and submit your review scores.
        </p>
      </div>

      <Card>
        {appsLoading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        )}

        {appsError && (
          <EmptyState
            title="Failed to load applications"
            description={appsError}
            action={{
              label: 'Retry',
              onClick: () => window.location.reload(),
            }}
          />
        )}

        {!appsLoading && !appsError && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <FormField
              label="Application"
              name="application"
              type="select"
              value={selectedAppId}
              onChange={handleAppChange}
              required
              placeholder="Select an application"
              options={appOptions}
            />

            {rubricLoading && (
              <div className="flex items-center justify-center py-8">
                <LoadingSpinner />
              </div>
            )}

            {!rubricLoading && selectedAppId && rubricKeys.length === 0 && (
              <p className="text-sm text-neutral-500 italic">
                No scoring rubric defined for this cycle. You may still submit general scores.
              </p>
            )}

            {!rubricLoading && rubricKeys.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-neutral-700 uppercase tracking-wider">
                  Scoring Criteria
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {rubricKeys.map((key) => (
                    <FormField
                      key={key}
                      label={key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                      name={`score-${key}`}
                      type="number"
                      value={scores[key] ?? 0}
                      onChange={handleScoreChange(key)}
                      required
                    />
                  ))}
                </div>
              </div>
            )}

            {selectedAppId && !rubricLoading && (
              <>
                <FormField
                  label="Comments"
                  name="comments"
                  type="textarea"
                  value={comments}
                  onChange={handleCommentsChange}
                  placeholder="Add any comments about this application…"
                  rows={4}
                />

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={submitting}
                    disabled={!selectedAppId}
                  >
                    Submit Score
                  </Button>
                </div>
              </>
            )}
          </form>
        )}
      </Card>

      {selectedAppId && (
        <Card
          header={
            <h2 className="text-lg font-semibold text-neutral-900">
              Previous Scores
            </h2>
          }
        >
          {totalsLoading && (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner />
            </div>
          )}

          {!totalsLoading && totals && totals.scores.length > 0 && (
            <DataTable<ScoreHistory>
              data={totals.scores}
              columns={scoreHistoryColumns}
              searchable
              searchPlaceholder="Search scores…"
              emptyMessage="No scores submitted yet"
            />
          )}

          {!totalsLoading && (!totals || totals.scores.length === 0) && (
            <EmptyState
              title="No scores yet"
              description="No reviewers have submitted scores for this application."
            />
          )}
        </Card>
      )}
    </div>
  );
};

export default ScoringForm;
