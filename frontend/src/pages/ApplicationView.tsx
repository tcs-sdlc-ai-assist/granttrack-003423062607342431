import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/useToast';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { StatusBadge } from '@/components/StatusBadge';
import { Tabs } from '@/components/Tabs';
import type { TabItem } from '@/components/Tabs';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { getApplication } from '@/api/applications';
import type { Application } from '@/types/application';

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface DetailRowProps {
  label: string;
  children: React.ReactNode;
}

const DetailRow: React.FC<DetailRowProps> = ({ label, children }) => (
  <div className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4 py-3 border-b border-neutral-100 last:border-b-0">
    <dt className="text-sm font-medium text-neutral-500 sm:w-40 shrink-0">
      {label}
    </dt>
    <dd className="text-sm text-neutral-900">{children}</dd>
  </div>
);

const ApplicationView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const [application, setApplication] = useState<Application | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    if (!id) return;

    const fetchApplication = async () => {
      setIsLoading(true);
      setErrorMessage('');
      try {
        const result = await getApplication(id);
        setApplication(result);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to load application.';
        setErrorMessage(message);
        toast.error(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchApplication();
  }, [id, toast]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (errorMessage || !application) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-neutral-900">Application Details</h1>
        <Card>
          <div className="text-center py-12">
            <svg
              className="h-12 w-12 mx-auto text-neutral-400 mb-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            </svg>
            <p className="text-sm text-error mb-4">
              {errorMessage || 'Application not found.'}
            </p>
            <Button variant="outline" onClick={() => navigate('/applications')}>
              Back to Applications
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const overviewTab: TabItem = {
    id: 'overview',
    label: 'Overview',
    content: (
      <dl className="divide-y divide-neutral-100">
        <DetailRow label="Status">
          <StatusBadge status={application.status} />
        </DetailRow>
        <DetailRow label="Application ID">
          <span className="font-mono text-xs">{application.id}</span>
        </DetailRow>
        <DetailRow label="Applicant ID">
          <span className="font-mono text-xs">{application.applicant_id}</span>
        </DetailRow>
        <DetailRow label="Cycle ID">
          <span className="font-mono text-xs">{application.cycle_id}</span>
        </DetailRow>
        <DetailRow label="Version">{application.version}</DetailRow>
        <DetailRow label="Submitted At">
          {formatDate(application.submitted_at)}
        </DetailRow>
        <DetailRow label="Created At">
          {formatDate(application.created_at)}
        </DetailRow>
        <DetailRow label="Updated At">
          {formatDate(application.updated_at)}
        </DetailRow>
      </dl>
    ),
  };

  const applicationDataTab: TabItem = {
    id: 'data',
    label: 'Application Data',
    content: (
      <div className="rounded-lg bg-neutral-50 border border-neutral-200 p-4 overflow-x-auto">
        <pre className="text-sm text-neutral-700 whitespace-pre-wrap break-words">
          {JSON.stringify(application.application_data, null, 2)}
        </pre>
      </div>
    ),
  };

  const attachmentsTab: TabItem = {
    id: 'attachments',
    label: 'Attachments',
    content: application.attachments ? (
      <div className="rounded-lg bg-neutral-50 border border-neutral-200 p-4 overflow-x-auto">
        <pre className="text-sm text-neutral-700 whitespace-pre-wrap break-words">
          {JSON.stringify(application.attachments, null, 2)}
        </pre>
      </div>
    ) : (
      <div className="text-center py-8">
        <svg
          className="h-10 w-10 mx-auto text-neutral-300 mb-3"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13"
          />
        </svg>
        <p className="text-sm text-neutral-500">No attachments.</p>
      </div>
    ),
  };

  const versionHistoryTab: TabItem = {
    id: 'history',
    label: 'Version History',
    content: (
      <div className="rounded-lg border border-neutral-200 overflow-hidden">
        <table className="min-w-full divide-y divide-neutral-200">
          <thead className="bg-neutral-50">
            <tr>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider"
              >
                Version
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider"
              >
                Status
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider"
              >
                Date
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-neutral-200">
            <tr>
              <td className="px-4 py-3 text-sm text-neutral-700">
                v{application.version}
              </td>
              <td className="px-4 py-3 text-sm">
                <StatusBadge status={application.status} />
              </td>
              <td className="px-4 py-3 text-sm text-neutral-700">
                {formatDate(application.updated_at)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    ),
  };

  const tabs: TabItem[] = [
    overviewTab,
    applicationDataTab,
    attachmentsTab,
    versionHistoryTab,
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            Application Details
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            <span className="font-mono">{application.id}</span>
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate('/applications')}>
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
          Back
        </Button>
      </div>

      {/* Confirmation Receipt */}
      {application.status === 'submitted' && application.confirmation_receipt && (
        <Card className="border-l-4 border-l-success bg-success-light/10">
          <div className="flex items-start gap-3">
            <svg
              className="h-6 w-6 text-success shrink-0 mt-0.5"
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
                d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <h3 className="text-sm font-semibold text-neutral-900 mb-1">
                Confirmation Receipt
              </h3>
              <pre className="text-xs text-neutral-600 whitespace-pre-wrap break-words">
                {JSON.stringify(application.confirmation_receipt, null, 2)}
              </pre>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <Tabs tabs={tabs} defaultTab="overview" />
      </Card>
    </div>
  );
};

export default ApplicationView;
