import React, { useState, useCallback, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { getComplianceStatus, getDeliverables, approveDeliverable } from '@/api/compliance';
import type { Deliverable, ComplianceStatus } from '@/types/compliance';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { FormField } from '@/components/FormField';
import { StatusBadge } from '@/components/StatusBadge';
import { DataTable } from '@/components/DataTable';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { EmptyState } from '@/components/EmptyState';
import type { DataTableColumn } from '@/components/DataTable';

/* ------------------------------------------------------------------ */
/*  Confirm action state                                               */
/* ------------------------------------------------------------------ */

interface ConfirmAction {
  deliverableId: string;
  action: 'approved' | 'rejected';
}

/* ------------------------------------------------------------------ */
/*  DeliverableReview page                                             */
/* ------------------------------------------------------------------ */

const DeliverableReview: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();

  const allowedRoles = ['compliance_officer', 'program_manager'];
  const hasAccess = user && allowedRoles.includes(user.role);

  /* ---- Search state ---- */
  const [granteeId, setGranteeId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('grantee_id') ?? '';
  });

  /* ---- Data state ---- */
  const [summary, setSummary] = useState<ComplianceStatus | null>(null);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  /* ---- Action state ---- */
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [isActioning, setIsActioning] = useState<boolean>(false);

  /* ---- Fetch deliverables ---- */
  const fetchData = useCallback(async () => {
    if (!granteeId.trim()) {
      toast.warning('Please enter a Grantee ID.');
      return;
    }

    setIsLoading(true);
    setError('');
    setSummary(null);
    setDeliverables([]);

    try {
      const [statusData, deliverablesData] = await Promise.all([
        getComplianceStatus(granteeId.trim()),
        getDeliverables(granteeId.trim()),
      ]);
      setSummary(statusData);
      setDeliverables(deliverablesData);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to fetch deliverables.';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [granteeId, toast]);

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      fetchData();
    },
    [fetchData],
  );

  /* ---- Approve / Reject ---- */
  const handleAction = useCallback(
    async () => {
      if (!confirmAction) return;

      setIsActioning(true);

      try {
        const updated = await approveDeliverable(confirmAction.deliverableId, {
          status: confirmAction.action,
        });

        setDeliverables((prev) =>
          prev.map((d) => (d.id === updated.id ? updated : d)),
        );

        const label = confirmAction.action === 'approved' ? 'approved' : 'rejected';
        toast.success(`Deliverable ${label} successfully.`);

        // Refresh summary counts
        if (granteeId.trim()) {
          try {
            const refreshed = await getComplianceStatus(granteeId.trim());
            setSummary(refreshed);
          } catch {
            // Non-critical — summary will be slightly stale
          }
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Action failed. Please try again.';
        toast.error(message);
      } finally {
        setIsActioning(false);
        setConfirmAction(null);
      }
    },
    [confirmAction, granteeId, toast],
  );

  /* ---- Table columns ---- */
  const columns: DataTableColumn<Deliverable & Record<string, unknown>>[] = useMemo(
    () => [
      {
        key: 'deliverable_type' as keyof (Deliverable & Record<string, unknown>),
        label: 'Type',
        sortable: true,
        render: (_val: unknown) => {
          const val = _val as string;
          const labels: Record<string, string> = {
            report: 'Report',
            milestone: 'Milestone',
            financial_report: 'Financial Report',
          };
          return (
            <span className="font-medium text-neutral-800">
              {labels[val] ?? val}
            </span>
          );
        },
      },
      {
        key: 'description' as keyof (Deliverable & Record<string, unknown>),
        label: 'Description',
        sortable: false,
        render: (_val: unknown) => {
          const val = _val as string;
          return (
            <span className="block max-w-xs truncate" title={val}>
              {val}
            </span>
          );
        },
      },
      {
        key: 'status' as keyof (Deliverable & Record<string, unknown>),
        label: 'Status',
        sortable: true,
        render: (_val: unknown) => {
          const val = _val as string;
          return <StatusBadge status={val} />;
        },
      },
      {
        key: 'submitted_at' as keyof (Deliverable & Record<string, unknown>),
        label: 'Submitted At',
        sortable: true,
        render: (_val: unknown) => {
          const val = _val as string;
          try {
            return new Date(val).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            });
          } catch {
            return val;
          }
        },
      },
      {
        key: 'id' as keyof (Deliverable & Record<string, unknown>),
        label: 'Actions',
        sortable: false,
        render: (_val: unknown, row: Deliverable & Record<string, unknown>) => {
          if (row.status !== 'pending') {
            return <span className="text-sm text-neutral-400">—</span>;
          }
          return (
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmAction({ deliverableId: row.id, action: 'approved' });
                }}
              >
                Approve
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmAction({ deliverableId: row.id, action: 'rejected' });
                }}
              >
                Reject
              </Button>
            </div>
          );
        },
      },
    ],
    [],
  );

  /* ---- Access guard ---- */
  if (!hasAccess) {
    return (
      <div className="p-6">
        <EmptyState
          icon={
            <svg className="h-12 w-12" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          }
          title="Access Denied"
          description="You do not have permission to review deliverables."
        />
      </div>
    );
  }

  const confirmTitle =
    confirmAction?.action === 'approved' ? 'Approve Deliverable' : 'Reject Deliverable';
  const confirmMessage =
    confirmAction?.action === 'approved'
      ? 'Are you sure you want to approve this deliverable? This action cannot be undone.'
      : 'Are you sure you want to reject this deliverable? This action cannot be undone.';
  const confirmVariant = confirmAction?.action === 'approved' ? 'primary' : 'danger';
  const confirmLabel = confirmAction?.action === 'approved' ? 'Approve' : 'Reject';

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Deliverable Review</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Enter a Grantee ID to view and review their submitted deliverables.
        </p>
      </div>

      {/* Search form */}
      <Card>
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-end gap-4">
          <div className="flex-1 w-full">
            <FormField
              label="Grantee ID"
              name="grantee_id"
              type="text"
              value={granteeId}
              onChange={(e) => setGranteeId(e.target.value)}
              placeholder="Enter grantee ID"
              required
            />
          </div>
          <Button type="submit" variant="primary" isLoading={isLoading} disabled={isLoading}>
            <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            Fetch Deliverables
          </Button>
        </form>
      </Card>

      {/* Loading */}
      {isLoading && (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {/* Error */}
      {error && !isLoading && (
        <EmptyState
          icon={
            <svg className="h-12 w-12 text-error" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          }
          title="Error"
          description={error}
          action={{ label: 'Retry', onClick: fetchData }}
        />
      )}

      {/* Summary + Table */}
      {summary && !isLoading && (
        <>
          {/* Summary bar */}
          <Card>
            <div className="flex flex-wrap items-center gap-6">
              <div className="text-sm text-neutral-600">
                <span className="font-medium text-neutral-900">Grantee:</span>{' '}
                {summary.grantee_id}
              </div>
              <div className="text-sm text-neutral-600">
                <span className="font-medium text-neutral-900">Total:</span>{' '}
                {summary.total_deliverables}
              </div>
              <div className="text-sm text-neutral-600">
                <span className="font-medium text-neutral-900">Approved:</span>{' '}
                <span className="text-success font-medium">{summary.approved}</span>
              </div>
              <div className="text-sm text-neutral-600">
                <span className="font-medium text-neutral-900">Pending:</span>{' '}
                <span className="text-warning font-medium">{summary.pending}</span>
              </div>
              <div className="text-sm text-neutral-600">
                <span className="font-medium text-neutral-900">Rejected:</span>{' '}
                <span className="text-error font-medium">{summary.rejected}</span>
              </div>
              <div>
                <StatusBadge
                  status={summary.is_compliant ? 'Compliant' : 'Non-Compliant'}
                  variant={summary.is_compliant ? 'success' : 'error'}
                />
              </div>
            </div>
          </Card>

          {/* Deliverables table */}
          <Card>
            <h2 className="text-lg font-semibold text-neutral-900 mb-4">Deliverables</h2>
            <DataTable<Deliverable & Record<string, unknown>>
              data={deliverables as (Deliverable & Record<string, unknown>)[]}
              columns={columns}
              isLoading={false}
              searchable
              searchPlaceholder="Search deliverables…"
              emptyMessage="No deliverables found for this grantee."
            />
          </Card>
        </>
      )}

      {/* Confirm dialog */}
      <ConfirmDialog
        isOpen={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleAction}
        title={confirmTitle}
        message={confirmMessage}
        confirmLabel={confirmLabel}
        cancelLabel="Cancel"
        variant={confirmVariant as 'primary' | 'danger'}
      />

      {/* Actioning overlay */}
      {isActioning && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-neutral-900/30">
          <LoadingSpinner size="lg" />
        </div>
      )}
    </div>
  );
};

export default DeliverableReview;
