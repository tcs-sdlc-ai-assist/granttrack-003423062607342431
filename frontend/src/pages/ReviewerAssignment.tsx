import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { FormField } from '@/components/FormField';
import { DataTable } from '@/components/DataTable';
import { StatusBadge } from '@/components/StatusBadge';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { assignReviewers } from '@/api/reviewers';
import { listCycles } from '@/api/grantCycles';
import { listApplications } from '@/api/applications';
import { apiGet } from '@/api/client';
import type { GrantCycle } from '@/types/grantCycle';
import type { Application } from '@/types/application';
import type {
  ReviewerAssignment as ReviewerAssignmentType,
  AssignmentMode,
} from '@/types/reviewer';
import type { User } from '@/types/common';
import type { DataTableColumn } from '@/components/DataTable';

type AssignmentRow = ReviewerAssignmentType & Record<string, unknown>;

const modeOptions = [
  { value: 'manual', label: 'Manual' },
  { value: 'rule_based', label: 'Rule-Based' },
];

const ReviewerAssignment: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [cycles, setCycles] = useState<GrantCycle[]>([]);
  const [cyclesLoading, setCyclesLoading] = useState<boolean>(true);

  const [selectedCycleId, setSelectedCycleId] = useState<string>('');
  const [assignmentMode, setAssignmentMode] = useState<AssignmentMode>('manual');

  const [applications, setApplications] = useState<Application[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState<boolean>(false);
  const [selectedAppIds, setSelectedAppIds] = useState<string[]>([]);

  const [reviewers, setReviewers] = useState<User[]>([]);
  const [reviewersLoading, setReviewersLoading] = useState<boolean>(false);
  const [selectedReviewerIds, setSelectedReviewerIds] = useState<string[]>([]);

  const [assignments, setAssignments] = useState<ReviewerAssignmentType[]>([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState<boolean>(false);
  const [assignmentsError, setAssignmentsError] = useState<string>('');

  const [isAssigning, setIsAssigning] = useState<boolean>(false);

  useEffect(() => {
    if (user && user.role !== 'program_manager') {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  useEffect(() => {
    const fetchCycles = async () => {
      setCyclesLoading(true);
      try {
        const response = await listCycles(1, 100);
        setCycles(response.items);
      } catch (err) {
        toast.error('Failed to load grant cycles');
      } finally {
        setCyclesLoading(false);
      }
    };
    fetchCycles();
  }, [toast]);

  const fetchApplications = useCallback(async (cycleId: string) => {
    setApplicationsLoading(true);
    try {
      const response = await listApplications(cycleId, 1);
      setApplications(response.items);
    } catch {
      toast.error('Failed to load applications');
    } finally {
      setApplicationsLoading(false);
    }
  }, [toast]);

  const fetchReviewers = useCallback(async () => {
    setReviewersLoading(true);
    try {
      const data = await apiGet<User[]>('/api/v1/users', {
        params: { role: 'reviewer' },
      });
      setReviewers(data);
    } catch {
      toast.error('Failed to load reviewers');
    } finally {
      setReviewersLoading(false);
    }
  }, [toast]);

  const fetchAssignments = useCallback(async (cycleId: string) => {
    setAssignmentsLoading(true);
    setAssignmentsError('');
    try {
      const data = await apiGet<ReviewerAssignmentType[]>(
        '/api/v1/reviewers/assignments',
        { params: { cycle_id: cycleId } },
      );
      setAssignments(data);
    } catch {
      setAssignmentsError('Failed to load existing assignments');
    } finally {
      setAssignmentsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedCycleId) {
      setApplications([]);
      setAssignments([]);
      setSelectedAppIds([]);
      setSelectedReviewerIds([]);
      return;
    }
    fetchApplications(selectedCycleId);
    fetchReviewers();
    fetchAssignments(selectedCycleId);
  }, [selectedCycleId, fetchApplications, fetchReviewers, fetchAssignments]);

  const handleCycleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    setSelectedCycleId(e.target.value);
    setSelectedAppIds([]);
    setSelectedReviewerIds([]);
  };

  const handleModeChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    setAssignmentMode(e.target.value as AssignmentMode);
  };

  const toggleAppSelection = (appId: string) => {
    setSelectedAppIds((prev) =>
      prev.includes(appId) ? prev.filter((id) => id !== appId) : [...prev, appId],
    );
  };

  const toggleReviewerSelection = (reviewerId: string) => {
    setSelectedReviewerIds((prev) =>
      prev.includes(reviewerId)
        ? prev.filter((id) => id !== reviewerId)
        : [...prev, reviewerId],
    );
  };

  const handleAssign = async () => {
    if (!selectedCycleId) {
      toast.warning('Please select a grant cycle');
      return;
    }
    if (selectedAppIds.length === 0) {
      toast.warning('Please select at least one application');
      return;
    }
    if (selectedReviewerIds.length === 0) {
      toast.warning('Please select at least one reviewer');
      return;
    }

    setIsAssigning(true);
    try {
      const newAssignments = await assignReviewers({
        cycle_id: selectedCycleId,
        application_ids: selectedAppIds,
        reviewer_ids: selectedReviewerIds,
        assignment_mode: assignmentMode,
      });
      setAssignments((prev) => [...newAssignments, ...prev]);
      setSelectedAppIds([]);
      setSelectedReviewerIds([]);
      toast.success(
        `Successfully assigned ${newAssignments.length} reviewer assignment(s)`,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to assign reviewers';
      toast.error(message);
    } finally {
      setIsAssigning(false);
    }
  };

  const cycleOptions = cycles.map((c) => ({ value: c.id, label: c.name }));

  const assignmentColumns: DataTableColumn<AssignmentRow>[] = [
    { key: 'application_id', label: 'Application ID', sortable: true },
    { key: 'reviewer_id', label: 'Reviewer ID', sortable: true },
    {
      key: 'assignment_mode',
      label: 'Mode',
      sortable: true,
      render: (value) => (
        <StatusBadge
          status={String(value)}
          variant={value === 'manual' ? 'primary' : 'secondary'}
        />
      ),
    },
    {
      key: 'assigned_at',
      label: 'Assigned At',
      sortable: true,
      render: (value) => {
        if (!value) return '—';
        const d = new Date(String(value));
        return d.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      },
    },
    { key: 'assigned_by', label: 'Assigned By', sortable: true },
  ];

  if (cyclesLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">
          Reviewer Assignment
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Assign reviewers to applications for a selected grant cycle.
        </p>
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            label="Grant Cycle"
            name="cycle_id"
            type="select"
            value={selectedCycleId}
            onChange={handleCycleChange}
            options={cycleOptions}
            placeholder="Select a grant cycle"
            required
          />
          <FormField
            label="Assignment Mode"
            name="assignment_mode"
            type="select"
            value={assignmentMode}
            onChange={handleModeChange}
            options={modeOptions}
            required
          />
        </div>
      </Card>

      {selectedCycleId && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card
            header={
              <h2 className="text-lg font-semibold text-neutral-800">
                Applications
                {selectedAppIds.length > 0 && (
                  <span className="ml-2 text-sm font-normal text-primary-600">
                    ({selectedAppIds.length} selected)
                  </span>
                )}
              </h2>
            }
          >
            {applicationsLoading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner />
              </div>
            ) : applications.length === 0 ? (
              <p className="text-sm text-neutral-500 py-4">
                No applications found for this cycle.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {applications.map((app) => (
                  <label
                    key={app.id}
                    className="flex items-center gap-3 p-3 rounded-lg border border-neutral-200 cursor-pointer hover:bg-neutral-50 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedAppIds.includes(app.id)}
                      onChange={() => toggleAppSelection(app.id)}
                      className="h-4 w-4 text-primary-600 rounded focus:ring-primary-500"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-neutral-800 truncate">
                        {app.id}
                      </p>
                      <p className="text-xs text-neutral-500">
                        Status: {app.status}
                      </p>
                    </div>
                    <StatusBadge status={app.status} />
                  </label>
                ))}
              </div>
            )}
          </Card>

          <Card
            header={
              <h2 className="text-lg font-semibold text-neutral-800">
                Reviewers
                {selectedReviewerIds.length > 0 && (
                  <span className="ml-2 text-sm font-normal text-primary-600">
                    ({selectedReviewerIds.length} selected)
                  </span>
                )}
              </h2>
            }
          >
            {reviewersLoading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner />
              </div>
            ) : reviewers.length === 0 ? (
              <p className="text-sm text-neutral-500 py-4">
                No reviewers available.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {reviewers.map((reviewer) => (
                  <label
                    key={reviewer.id}
                    className="flex items-center gap-3 p-3 rounded-lg border border-neutral-200 cursor-pointer hover:bg-neutral-50 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedReviewerIds.includes(reviewer.id)}
                      onChange={() => toggleReviewerSelection(reviewer.id)}
                      className="h-4 w-4 text-primary-600 rounded focus:ring-primary-500"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-neutral-800 truncate">
                        {reviewer.full_name}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {reviewer.email}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {selectedCycleId && (
        <div className="flex justify-end">
          <Button
            variant="primary"
            size="lg"
            onClick={handleAssign}
            isLoading={isAssigning}
            disabled={
              selectedAppIds.length === 0 || selectedReviewerIds.length === 0
            }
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
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            Assign Reviewers
          </Button>
        </div>
      )}

      {selectedCycleId && (
        <Card
          header={
            <h2 className="text-lg font-semibold text-neutral-800">
              Existing Assignments
            </h2>
          }
        >
          <DataTable<AssignmentRow>
            data={assignments as AssignmentRow[]}
            columns={assignmentColumns}
            isLoading={assignmentsLoading}
            searchable
            searchPlaceholder="Search assignments…"
            emptyMessage="No assignments for this cycle yet"
            errorMessage={assignmentsError || undefined}
            onRetry={() => fetchAssignments(selectedCycleId)}
          />
        </Card>
      )}
    </div>
  );
};

export default ReviewerAssignment;
