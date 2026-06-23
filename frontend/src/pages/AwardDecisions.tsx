import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { FormField } from '@/components/FormField';
import { DataTable } from '@/components/DataTable';
import { StatusBadge } from '@/components/StatusBadge';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { EmptyState } from '@/components/EmptyState';
import { listApplications } from '@/api/applications';
import { recordDecision, getDecisionHistory } from '@/api/awards';
import type { Application } from '@/types/application';
import type { AwardDecision, AwardDecisionStatus } from '@/types/award';
import type { DataTableColumn } from '@/components/DataTable';
import type { FormFieldOption } from '@/components/FormField';

const decisionOptions: FormFieldOption[] = [
  { value: 'awarded', label: 'Awarded' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'pending', label: 'Pending' },
];

const historyColumns: DataTableColumn<AwardDecision>[] = [
  {
    key: 'decision',
    label: 'Decision',
    sortable: true,
    render: (value) => <StatusBadge status={String(value)} />,
  },
  {
    key: 'amount',
    label: 'Amount',
    sortable: true,
    render: (value) =>
      value != null
        ? `$${Number(value).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
        : '—',
  },
  { key: 'decided_by', label: 'Decided By', sortable: true },
  {
    key: 'decided_at',
    label: 'Date',
    sortable: true,
    render: (value) =>
      value ? new Date(String(value)).toLocaleString() : '—',
  },
];

const AwardDecisions: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [applications, setApplications] = useState<Application[]>([]);
  const [appsLoading, setAppsLoading] = useState<boolean>(true);

  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [decision, setDecision] = useState<AwardDecisionStatus | ''>('');
  const [amount, setAmount] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const [history, setHistory] = useState<AwardDecision[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);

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

  const loadHistory = useCallback(
    async (applicationId: string) => {
      setHistoryLoading(true);
      try {
        const data = await getDecisionHistory(applicationId);
        setHistory(data);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to load decision history';
        toast.error(message);
        setHistory([]);
      } finally {
        setHistoryLoading(false);
      }
    },
    [toast],
  );

  const handleAppChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const appId = e.target.value;
      setSelectedAppId(appId);
      setDecision('');
      setAmount('');
      setErrors({});
      setHistory([]);
      if (appId) {
        loadHistory(appId);
      }
    },
    [loadHistory],
  );

  const handleDecisionChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const val = e.target.value as AwardDecisionStatus | '';
      setDecision(val);
      if (val !== 'awarded') {
        setAmount('');
      }
      setErrors((prev) => {
        const next = { ...prev };
        delete next.decision;
        return next;
      });
    },
    [],
  );

  const handleAmountChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setAmount(e.target.value);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.amount;
        return next;
      });
    },
    [],
  );

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};
    if (!selectedAppId) {
      newErrors.application = 'Please select an application';
    }
    if (!decision) {
      newErrors.decision = 'Please select a decision';
    }
    if (decision === 'awarded') {
      const numAmount = Number(amount);
      if (!amount || isNaN(numAmount) || numAmount <= 0) {
        newErrors.amount = 'Please enter a valid award amount greater than 0';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [selectedAppId, decision, amount]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!validate()) return;

      setSubmitting(true);
      try {
        await recordDecision({
          application_id: selectedAppId,
          decision: decision as AwardDecisionStatus,
          amount: decision === 'awarded' ? Number(amount) : undefined,
        });
        toast.success('Decision recorded successfully');
        setDecision('');
        setAmount('');
        setErrors({});
        loadHistory(selectedAppId);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to record decision';
        toast.error(message);
      } finally {
        setSubmitting(false);
      }
    },
    [selectedAppId, decision, amount, validate, toast, loadHistory],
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
        <h1 className="text-2xl font-bold text-neutral-900">Award Decisions</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Record funding decisions for reviewed applications.
        </p>
      </div>

      <Card
        header={
          <h2 className="text-lg font-semibold text-neutral-900">
            Record Decision
          </h2>
        }
      >
        {appsLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <FormField
              label="Application"
              name="application"
              type="select"
              value={selectedAppId}
              onChange={handleAppChange}
              required
              placeholder="Select an application"
              options={appOptions}
              error={errors.application}
            />

            <FormField
              label="Decision"
              name="decision"
              type="select"
              value={decision}
              onChange={handleDecisionChange}
              required
              placeholder="Select a decision"
              options={decisionOptions}
              error={errors.decision}
              disabled={!selectedAppId}
            />

            {decision === 'awarded' && (
              <FormField
                label="Award Amount ($)"
                name="amount"
                type="number"
                value={amount}
                onChange={handleAmountChange}
                required
                placeholder="Enter award amount"
                error={errors.amount}
              />
            )}

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="primary"
                isLoading={submitting}
                disabled={!selectedAppId || !decision}
              >
                Record Decision
              </Button>
            </div>
          </form>
        )}
      </Card>

      {selectedAppId && (
        <Card
          header={
            <h2 className="text-lg font-semibold text-neutral-900">
              Decision History
            </h2>
          }
        >
          {historyLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner />
            </div>
          ) : history.length > 0 ? (
            <DataTable<AwardDecision>
              data={history}
              columns={historyColumns}
              searchable
              searchPlaceholder="Search decisions…"
              emptyMessage="No decisions recorded"
            />
          ) : (
            <EmptyState
              title="No decisions yet"
              description="No award decisions have been recorded for this application."
            />
          )}
        </Card>
      )}
    </div>
  );
};

export default AwardDecisions;
