import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { FormField } from '@/components/FormField';
import { DataTable } from '@/components/DataTable';
import { StatusBadge } from '@/components/StatusBadge';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { discloseConflict } from '@/api/reviewers';
import { listApplications } from '@/api/applications';
import { apiGet } from '@/api/client';
import type { Application } from '@/types/application';
import type { ConflictDisclosure } from '@/types/reviewer';
import type { DataTableColumn } from '@/components/DataTable';

type ConflictRow = ConflictDisclosure & Record<string, unknown>;

interface FormErrors {
  application_id?: string;
  conflict_type?: string;
  details?: string;
}

const ReviewerConflicts: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [applications, setApplications] = useState<Application[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState<boolean>(true);

  const [conflicts, setConflicts] = useState<ConflictDisclosure[]>([]);
  const [conflictsLoading, setConflictsLoading] = useState<boolean>(true);
  const [conflictsError, setConflictsError] = useState<string>('');

  const [applicationId, setApplicationId] = useState<string>('');
  const [conflictType, setConflictType] = useState<string>('');
  const [details, setDetails] = useState<string>('');
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const fetchConflicts = useCallback(async () => {
    setConflictsLoading(true);
    setConflictsError('');
    try {
      const data = await apiGet<ConflictDisclosure[]>(
        '/api/v1/reviewers/conflicts',
      );
      setConflicts(data);
    } catch {
      setConflictsError('Failed to load your conflict disclosures');
    } finally {
      setConflictsLoading(false);
    }
  }, []);

  useEffect(() => {
    const fetchApplications = async () => {
      setApplicationsLoading(true);
      try {
        const response = await listApplications(undefined, 1);
        setApplications(response.items);
      } catch {
        toast.error('Failed to load applications');
      } finally {
        setApplicationsLoading(false);
      }
    };

    fetchApplications();
    fetchConflicts();
  }, [toast, fetchConflicts]);

  const validateForm = (): boolean => {
    const errors: FormErrors = {};

    if (!applicationId) {
      errors.application_id = 'Please select an application';
    }
    if (!conflictType.trim()) {
      errors.conflict_type = 'Conflict type is required';
    }
    if (!details.trim()) {
      errors.details = 'Details are required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const newConflict = await discloseConflict({
        application_id: applicationId,
        conflict_type: conflictType.trim(),
        details: details.trim(),
      });
      setConflicts((prev) => [newConflict, ...prev]);
      setApplicationId('');
      setConflictType('');
      setDetails('');
      setFormErrors({});
      toast.success('Conflict disclosure submitted successfully');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to submit conflict disclosure';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setApplicationId('');
    setConflictType('');
    setDetails('');
    setFormErrors({});
  };

  const applicationOptions = applications.map((app) => ({
    value: app.id,
    label: `${app.id} (${app.status})`,
  }));

  const formatDate = (dateStr: string): string => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const conflictColumns: DataTableColumn<ConflictRow>[] = [
    { key: 'application_id', label: 'Application ID', sortable: true },
    { key: 'conflict_type', label: 'Conflict Type', sortable: true },
    {
      key: 'details',
      label: 'Details',
      render: (value) => (
        <span className="block max-w-xs truncate" title={String(value ?? '')}>
          {String(value ?? '—')}
        </span>
      ),
    },
    {
      key: 'disclosed_at',
      label: 'Disclosed At',
      sortable: true,
      render: (value) => formatDate(String(value ?? '')),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (value) => <StatusBadge status={String(value ?? 'active')} />,
    },
  ];

  const activeCount = conflicts.filter((c) => c.status === 'active').length;
  const resolvedCount = conflicts.filter((c) => c.status === 'resolved').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">
          Conflict Disclosures
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Disclose conflicts of interest for applications you are assigned to
          review.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center gap-3">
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
              <p className="text-2xl font-bold text-neutral-900">{activeCount}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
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
              <p className="text-sm text-neutral-500">Resolved Conflicts</p>
              <p className="text-2xl font-bold text-neutral-900">
                {resolvedCount}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Card
        header={
          <h2 className="text-lg font-semibold text-neutral-800">
            Disclose a New Conflict
          </h2>
        }
      >
        {applicationsLoading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField
              label="Application"
              name="application_id"
              type="select"
              value={applicationId}
              onChange={(e) => {
                setApplicationId(e.target.value);
                setFormErrors((prev) => ({ ...prev, application_id: undefined }));
              }}
              options={applicationOptions}
              placeholder="Select an application"
              error={formErrors.application_id}
              required
            />
            <FormField
              label="Conflict Type"
              name="conflict_type"
              type="text"
              value={conflictType}
              onChange={(e) => {
                setConflictType(e.target.value);
                setFormErrors((prev) => ({ ...prev, conflict_type: undefined }));
              }}
              placeholder="e.g., Financial, Personal, Institutional"
              error={formErrors.conflict_type}
              required
            />
            <FormField
              label="Details"
              name="details"
              type="textarea"
              value={details}
              onChange={(e) => {
                setDetails(e.target.value);
                setFormErrors((prev) => ({ ...prev, details: undefined }));
              }}
              placeholder="Describe the nature of the conflict of interest…"
              rows={4}
              error={formErrors.details}
              required
            />
            <div className="flex items-center gap-3 pt-2">
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                disabled={isSubmitting}
              >
                Submit Disclosure
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                disabled={isSubmitting}
              >
                Reset
              </Button>
            </div>
          </form>
        )}
      </Card>

      <Card
        header={
          <h2 className="text-lg font-semibold text-neutral-800">
            Your Conflict Disclosures
          </h2>
        }
      >
        <DataTable<ConflictRow>
          data={conflicts as ConflictRow[]}
          columns={conflictColumns}
          isLoading={conflictsLoading}
          searchable
          searchPlaceholder="Search conflicts…"
          emptyMessage="You have no conflict disclosures"
          errorMessage={conflictsError || undefined}
          onRetry={fetchConflicts}
        />
      </Card>
    </div>
  );
};

export default ReviewerConflicts;
