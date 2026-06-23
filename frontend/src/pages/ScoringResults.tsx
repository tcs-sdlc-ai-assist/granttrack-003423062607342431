import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Card } from '@/components/Card';
import { FormField } from '@/components/FormField';
import { DataTable } from '@/components/DataTable';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { EmptyState } from '@/components/EmptyState';
import { listApplications } from '@/api/applications';
import { getTotals } from '@/api/scoring';
import type { Application } from '@/types/application';
import type { ScoreHistory, ScoreTotals } from '@/types/scoring';
import type { DataTableColumn } from '@/components/DataTable';

const scoreColumns: DataTableColumn<ScoreHistory>[] = [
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

interface BarChartItem {
  label: string;
  value: number;
}

const ScoreBarChart: React.FC<{ items: BarChartItem[] }> = ({ items }) => {
  const maxValue = useMemo(
    () => Math.max(...items.map((i) => i.value), 1),
    [items],
  );

  return (
    <div className="space-y-3" role="img" aria-label="Score distribution chart">
      {items.map((item) => {
        const pct = Math.round((item.value / maxValue) * 100);
        return (
          <div key={item.label} className="flex items-center gap-3">
            <span className="text-xs text-neutral-600 w-24 truncate" title={item.label}>
              {item.label}
            </span>
            <div className="flex-1 bg-neutral-100 rounded-full h-5 overflow-hidden">
              <div
                className="bg-primary-600 h-5 rounded-full transition-all duration-500 ease-out flex items-center justify-end pr-2"
                style={{ width: `${Math.max(pct, 4)}%` }}
              >
                <span className="text-[10px] font-semibold text-white leading-none">
                  {item.value}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const ScoringResults: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [applications, setApplications] = useState<Application[]>([]);
  const [appsLoading, setAppsLoading] = useState<boolean>(true);

  const [selectedAppId, setSelectedAppId] = useState<string>(
    searchParams.get('applicationId') ?? '',
  );

  const [totals, setTotals] = useState<ScoreTotals | null>(null);
  const [totalsLoading, setTotalsLoading] = useState<boolean>(false);
  const [totalsError, setTotalsError] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const loadApps = async () => {
      setAppsLoading(true);
      try {
        const data = await listApplications();
        if (!cancelled) {
          setApplications(data.items);
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Failed to load applications';
          toast.error(message);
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
  }, [toast]);

  const loadTotals = useCallback(
    async (applicationId: string) => {
      setTotalsLoading(true);
      setTotalsError('');
      setTotals(null);
      try {
        const data = await getTotals(applicationId);
        setTotals(data);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to load scoring results';
        setTotalsError(message);
        toast.error(message);
      } finally {
        setTotalsLoading(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    if (selectedAppId) {
      loadTotals(selectedAppId);
    }
  }, [selectedAppId, loadTotals]);

  const handleAppChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const appId = e.target.value;
      setSelectedAppId(appId);
      if (appId) {
        setSearchParams({ applicationId: appId });
      } else {
        setSearchParams({});
      }
    },
    [setSearchParams],
  );

  const barChartItems: BarChartItem[] = useMemo(() => {
    if (!totals || totals.scores.length === 0) return [];
    return totals.scores.map((s, idx) => ({
      label: `Reviewer ${idx + 1}`,
      value: s.total,
    }));
  }, [totals]);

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
        <h1 className="text-2xl font-bold text-neutral-900">Scoring Results</h1>
        <p className="mt-1 text-sm text-neutral-500">
          View aggregated scores and individual reviewer breakdowns.
        </p>
      </div>

      <Card>
        {appsLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <FormField
            label="Application"
            name="application"
            type="select"
            value={selectedAppId}
            onChange={handleAppChange}
            placeholder="Select an application"
            options={appOptions}
          />
        )}
      </Card>

      {selectedAppId && totalsLoading && (
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {selectedAppId && totalsError && (
        <Card>
          <EmptyState
            title="Failed to load results"
            description={totalsError}
            action={{ label: 'Retry', onClick: () => loadTotals(selectedAppId) }}
          />
        </Card>
      )}

      {selectedAppId && !totalsLoading && !totalsError && totals && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <div className="text-center">
                <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Total Score
                </p>
                <p className="mt-1 text-3xl font-bold text-primary-600">
                  {totals.total.toFixed(1)}
                </p>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Variance
                </p>
                <p className="mt-1 text-3xl font-bold text-secondary-600">
                  {totals.variance.toFixed(2)}
                </p>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Reviewers
                </p>
                <p className="mt-1 text-3xl font-bold text-neutral-800">
                  {totals.reviewer_count}
                </p>
              </div>
            </Card>
          </div>

          {barChartItems.length > 0 && (
            <Card
              header={
                <h2 className="text-lg font-semibold text-neutral-900">
                  Score Distribution
                </h2>
              }
            >
              <ScoreBarChart items={barChartItems} />
            </Card>
          )}

          <Card
            header={
              <h2 className="text-lg font-semibold text-neutral-900">
                Individual Reviewer Scores
              </h2>
            }
          >
            {totals.scores.length > 0 ? (
              <DataTable<ScoreHistory>
                data={totals.scores}
                columns={scoreColumns}
                searchable
                searchPlaceholder="Search reviewers…"
                emptyMessage="No scores submitted yet"
              />
            ) : (
              <EmptyState
                title="No scores yet"
                description="No reviewers have submitted scores for this application."
              />
            )}
          </Card>
        </>
      )}

      {selectedAppId && !totalsLoading && !totalsError && !totals && (
        <Card>
          <EmptyState
            title="No scoring data"
            description="No scores have been recorded for this application yet."
          />
        </Card>
      )}
    </div>
  );
};

export default ScoringResults;
