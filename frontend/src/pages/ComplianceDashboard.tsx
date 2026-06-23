import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { getComplianceStatus } from '@/api/compliance';
import type { ComplianceStatus } from '@/types/compliance';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { StatusBadge } from '@/components/StatusBadge';
import { FormField } from '@/components/FormField';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { EmptyState } from '@/components/EmptyState';

/* ------------------------------------------------------------------ */
/*  SVG icon helpers (inline, stroke-based, 24×24, aria-hidden)       */
/* ------------------------------------------------------------------ */

const ClipboardCheckIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15a2.25 2.25 0 011.65 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 3.98 8.25 4.653 8.25 5.5v.75h7.5v-.75c0-.847-.845-1.52-1.476-1.584-.374-.03-.748-.057-1.124-.08m-5.8 0c-.376.023-.75.05-1.124.08C5.095 3.98 4.25 4.653 4.25 5.5v13.25c0 .621.504 1.125 1.125 1.125h13.25c.621 0 1.125-.504 1.125-1.125V5.5c0-.847-.845-1.52-1.476-1.584-.374-.03-.748-.057-1.124-.08" />
  </svg>
);

const CheckCircleIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ClockIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const XCircleIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ShieldCheckIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  KPI card helper                                                    */
/* ------------------------------------------------------------------ */

interface KpiCardProps {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  colorClass: string;
}

const KpiCard: React.FC<KpiCardProps> = ({ icon, label, value, colorClass }) => (
  <Card>
    <div className="flex items-center gap-4">
      <div className={`flex items-center justify-center h-12 w-12 rounded-lg ${colorClass}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-neutral-500">{label}</p>
        <p className="text-2xl font-bold text-neutral-900">{value}</p>
      </div>
    </div>
  </Card>
);

/* ------------------------------------------------------------------ */
/*  ComplianceDashboard page                                           */
/* ------------------------------------------------------------------ */

const ComplianceDashboard: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [granteeId, setGranteeId] = useState<string>('');
  const [status, setStatus] = useState<ComplianceStatus | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const allowedRoles = ['compliance_officer', 'program_manager'];
  const hasAccess = user && allowedRoles.includes(user.role);

  const fetchStatus = useCallback(async () => {
    if (!granteeId.trim()) {
      toast.warning('Please enter a Grantee ID.');
      return;
    }

    setIsLoading(true);
    setError('');
    setStatus(null);

    try {
      const data = await getComplianceStatus(granteeId.trim());
      setStatus(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to fetch compliance status.';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [granteeId, toast]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      fetchStatus();
    },
    [fetchStatus],
  );

  useEffect(() => {
    // Reset status when grantee id changes
    setStatus(null);
    setError('');
  }, [granteeId]);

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
          description="You do not have permission to view the compliance dashboard."
        />
      </div>
    );
  }

  const progressPercent =
    status && status.total_deliverables > 0
      ? Math.round((status.approved / status.total_deliverables) * 100)
      : 0;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Compliance Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Enter a Grantee ID to view their compliance status and deliverables overview.
        </p>
      </div>

      {/* Search form */}
      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-end gap-4">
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
            View Status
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
          action={{ label: 'Retry', onClick: fetchStatus }}
        />
      )}

      {/* Results */}
      {status && !isLoading && (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <KpiCard
              icon={<ClipboardCheckIcon />}
              label="Total Deliverables"
              value={status.total_deliverables}
              colorClass="bg-primary-100 text-primary-600"
            />
            <KpiCard
              icon={<CheckCircleIcon />}
              label="Approved"
              value={status.approved}
              colorClass="bg-success-light text-success"
            />
            <KpiCard
              icon={<ClockIcon />}
              label="Pending"
              value={status.pending}
              colorClass="bg-warning-light text-warning"
            />
            <KpiCard
              icon={<XCircleIcon />}
              label="Rejected"
              value={status.rejected}
              colorClass="bg-error-light text-error"
            />
            <KpiCard
              icon={<ShieldCheckIcon />}
              label="Compliance Status"
              value={
                <StatusBadge
                  status={status.is_compliant ? 'approved' : 'rejected'}
                  variant={status.is_compliant ? 'success' : 'error'}
                />
              }
              colorClass={status.is_compliant ? 'bg-success-light text-success' : 'bg-error-light text-error'}
            />
          </div>

          {/* Progress bar */}
          <Card>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-neutral-900">Approval Progress</h2>
                <span className="text-sm font-medium text-neutral-600">
                  {status.approved} / {status.total_deliverables} approved ({progressPercent}%)
                </span>
              </div>
              <div className="w-full bg-neutral-200 rounded-full h-3 overflow-hidden" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Deliverable approval progress">
                <div
                  className="h-3 rounded-full bg-primary-600 transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </Card>

          {/* View Deliverables section */}
          <Card>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-neutral-900">View Deliverables</h2>
                <p className="text-sm text-neutral-500 mt-1">
                  Review and manage deliverables for grantee <span className="font-medium text-neutral-700">{status.grantee_id}</span>.
                </p>
              </div>
              <Button
                variant="primary"
                onClick={() => {
                  window.location.href = `/compliance/review?grantee_id=${encodeURIComponent(status.grantee_id)}`;
                }}
              >
                <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                View Deliverables
              </Button>
            </div>
          </Card>
        </>
      )}
    </div>
  );
};

export default ComplianceDashboard;
