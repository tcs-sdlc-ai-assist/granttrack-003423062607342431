import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Tabs } from '@/components/Tabs';
import type { TabItem } from '@/components/Tabs';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { StatusBadge } from '@/components/StatusBadge';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { getCycle } from '@/api/grantCycles';
import type { GrantCycle } from '@/types/grantCycle';

function deriveCycleStatus(startDate: string, endDate: string): string {
  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (now < start) return 'upcoming';
  if (now > end) return 'closed';
  return 'active';
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatDateTime(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface JsonDisplayProps {
  data: Record<string, unknown>;
  label: string;
}

const JsonDisplay: React.FC<JsonDisplayProps> = ({ data, label }) => {
  const isEmpty =
    data === null ||
    data === undefined ||
    (typeof data === 'object' && Object.keys(data).length === 0);

  return (
    <Card>
      <h3 className="text-sm font-medium text-neutral-500 mb-3">{label}</h3>
      {isEmpty ? (
        <p className="text-sm text-neutral-400 italic">No data configured.</p>
      ) : (
        <pre className="bg-neutral-50 rounded-lg p-4 text-sm text-neutral-800 overflow-x-auto whitespace-pre-wrap break-words font-mono">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </Card>
  );
};

const GrantCycleView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [cycle, setCycle] = useState<GrantCycle | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const isProgramManager = user?.role === 'program_manager';

  useEffect(() => {
    if (!id) return;

    const fetchCycle = async () => {
      setIsLoading(true);
      setErrorMessage('');
      try {
        const data = await getCycle(id);
        setCycle(data);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to load grant cycle.';
        setErrorMessage(message);
        toast.error(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCycle();
  }, [id, toast]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (errorMessage || !cycle) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <div className="text-center py-8">
            <p className="text-error mb-4">
              {errorMessage || 'Grant cycle not found.'}
            </p>
            <Button variant="outline" onClick={() => navigate('/grant-cycles')}>
              Back to Grant Cycles
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const status = deriveCycleStatus(cycle.start_date, cycle.end_date);

  const overviewContent = (
    <Card>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
        <div>
          <dt className="text-sm font-medium text-neutral-500">Cycle Name</dt>
          <dd className="mt-1 text-sm text-neutral-900">{cycle.name}</dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-neutral-500">Status</dt>
          <dd className="mt-1">
            <StatusBadge status={status} />
          </dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-neutral-500">Start Date</dt>
          <dd className="mt-1 text-sm text-neutral-900">
            {formatDate(cycle.start_date)}
          </dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-neutral-500">End Date</dt>
          <dd className="mt-1 text-sm text-neutral-900">
            {formatDate(cycle.end_date)}
          </dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-neutral-500">Created By</dt>
          <dd className="mt-1 text-sm text-neutral-900">{cycle.created_by}</dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-neutral-500">Created At</dt>
          <dd className="mt-1 text-sm text-neutral-900">
            {formatDateTime(cycle.created_at)}
          </dd>
        </div>
      </dl>
    </Card>
  );

  const tabs: TabItem[] = [
    {
      id: 'overview',
      label: 'Overview',
      content: overviewContent,
    },
    {
      id: 'eligibility',
      label: 'Eligibility',
      content: (
        <JsonDisplay
          data={cycle.eligibility_criteria}
          label="Eligibility Criteria"
        />
      ),
    },
    {
      id: 'form-schema',
      label: 'Form Schema',
      content: <JsonDisplay data={cycle.form_schema} label="Form Schema" />,
    },
    {
      id: 'scoring-rubric',
      label: 'Scoring Rubric',
      content: (
        <JsonDisplay data={cycle.scoring_rubric} label="Scoring Rubric" />
      ),
    },
    {
      id: 'budget-template',
      label: 'Budget Template',
      content: (
        <JsonDisplay data={cycle.budget_template} label="Budget Template" />
      ),
    },
    {
      id: 'attachment-rules',
      label: 'Attachment Rules',
      content: (
        <JsonDisplay data={cycle.attachment_rules} label="Attachment Rules" />
      ),
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/grant-cycles')}
              className="text-neutral-400 hover:text-neutral-600 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 rounded"
              aria-label="Back to grant cycles"
            >
              <svg
                className="h-5 w-5"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                />
              </svg>
            </button>
            <h1 className="text-2xl font-bold text-neutral-900">
              {cycle.name}
            </h1>
          </div>
          <p className="mt-1 text-sm text-neutral-500 ml-8">
            Grant cycle details and configuration.
          </p>
        </div>
        {isProgramManager && (
          <Button
            variant="outline"
            onClick={() => navigate(`/grant-cycles/${id}/edit`)}
          >
            <svg
              className="h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
              />
            </svg>
            Edit
          </Button>
        )}
      </div>

      <Tabs tabs={tabs} defaultTab="overview" />
    </div>
  );
};

export default GrantCycleView;
