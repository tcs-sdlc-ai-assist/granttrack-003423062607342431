import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Card } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { StatusBadge } from '@/components/StatusBadge';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { getAccessibleApplications } from '@/api/reviewers';
import { apiGet } from '@/api/client';
import type { Application } from '@/types/application';
import type { ConflictDisclosure } from '@/types/reviewer';
import type { DataTableColumn } from '@/components/DataTable';

type ApplicationRow = Application & Record<string, unknown>;

const ReviewerDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [applications, setApplications] = useState<Application[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState<boolean>(true);
  const [applicationsError, setApplicationsError] = useState<string>('');

  const [conflicts, setConflicts] = useState<ConflictDisclosure[]>([]);
  const [conflictsLoading, setConflictsLoading] = useState<boolean>(true);

  const fetchApplications = useCallback(async () => {
    setApplicationsLoading(true);
    setApplicationsError('');
    try {
      const data = await getAccessibleApplications();
      setApplications(data);
    } catch {
      setApplicationsError('Failed to load accessible applications');
    } finally {
      setApplicationsLoading(false);
    }
  }, []);

  const fetchConflicts = useCallback(async () => {
    setConflictsLoading(true);
    try {
      const data = await apiGet<ConflictDisclosure[]>(
        '/api/v1/reviewers/conflicts',
      );
      setConflicts(data);
    } catch {
      toast.error('Failed to load conflict summary');
    } finally {
      setConflictsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchApplications();
    fetchConflicts();
  }, [fetchApplications, fetchConflicts]);

  const handleRowClick = (row: ApplicationRow) => {
    navigate(`/applications/${row.id}`);
  };

  const applicationColumns: DataTableColumn<ApplicationRow>[] = [
    { key: 'id', label: 'Application ID', sortable: true },
    { key: 'cycle_id', label: 'Cycle ID', sortable: true },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (value) => <StatusBadge status={String(value ?? 'draft')} />,
    },
  ];

  const activeConflicts = conflicts.filter((c) => c.status === 'active');
  const resolvedConflicts = conflicts.filter((c) => c.status === 'resolved');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">
          Reviewer Dashboard
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Welcome back, {user?.full_name ?? 'Reviewer'}. Review your assigned
          applications and conflict status.
        </p>
      </div>

      <Card
        header={
          <div className="flex items-center gap-2">
            <svg
              className="h-5 w-5 text-primary-600"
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
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            </svg>
            <h2 className="text-lg font-semibold text-neutral-800">
              Conflict Summary
            </h2>
          </div>
        }
      >
        {conflictsLoading ? (
          <div className="flex justify-center py-6">
            <LoadingSpinner />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-3 p-4 rounded-lg bg-neutral-50">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100">
                <svg
                  className="h-5 w-5 text-primary-600"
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
                    d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-sm text-neutral-500">Total Disclosures</p>
                <p className="text-xl font-bold text-neutral-900">
                  {conflicts.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 rounded-lg bg-neutral-50">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
                <svg
                  className="h-5 w-5 text-warning"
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
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-sm text-neutral-500">Active Conflicts</p>
                <p className="text-xl font-bold text-neutral-900">
                  {activeConflicts.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 rounded-lg bg-neutral-50">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                <svg
                  className="h-5 w-5 text-success"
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
              </div>
              <div>
                <p className="text-sm text-neutral-500">Resolved</p>
                <p className="text-xl font-bold text-neutral-900">
                  {resolvedConflicts.length}
                </p>
              </div>
            </div>
          </div>
        )}
      </Card>

      <Card
        header={
          <h2 className="text-lg font-semibold text-neutral-800">
            Accessible Applications
            <span className="ml-2 text-sm font-normal text-neutral-500">
              (No active conflicts)
            </span>
          </h2>
        }
      >
        <DataTable<ApplicationRow>
          data={applications as ApplicationRow[]}
          columns={applicationColumns}
          isLoading={applicationsLoading}
          searchable
          searchPlaceholder="Search applications…"
          onRowClick={handleRowClick}
          emptyMessage="No accessible applications at this time"
          errorMessage={applicationsError || undefined}
          onRetry={fetchApplications}
        />
      </Card>
    </div>
  );
};

export default ReviewerDashboard;
