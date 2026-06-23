import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DataTable } from '@/components/DataTable';
import type { DataTableColumn } from '@/components/DataTable';
import { Button } from '@/components/Button';
import { StatusBadge } from '@/components/StatusBadge';
import { Card } from '@/components/Card';
import { listApplications } from '@/api/applications';
import type { Application } from '@/types/application';

function truncateId(id: string): string {
  if (!id) return '—';
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

type ApplicationRow = Application & Record<string, unknown>;

const columns: DataTableColumn<ApplicationRow>[] = [
  {
    key: 'id',
    label: 'ID',
    sortable: true,
    render: (value) => (
      <span className="font-mono text-xs" title={String(value ?? '')}>
        {truncateId(String(value ?? ''))}
      </span>
    ),
  },
  {
    key: 'cycle_id',
    label: 'Cycle',
    sortable: true,
    render: (value) => (
      <span className="font-mono text-xs" title={String(value ?? '')}>
        {truncateId(String(value ?? ''))}
      </span>
    ),
  },
  {
    key: 'status',
    label: 'Status',
    sortable: true,
    render: (value) => <StatusBadge status={String(value ?? 'draft')} />,
  },
  {
    key: 'version',
    label: 'Version',
    sortable: true,
  },
  {
    key: 'submitted_at',
    label: 'Submitted',
    sortable: true,
    render: (value) => formatDate(value as string | null),
  },
  {
    key: 'created_at',
    label: 'Created',
    sortable: true,
    render: (value) => formatDate(String(value ?? '')),
  },
];

const PAGE_SIZE = 10;

const ApplicationList: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [data, setData] = useState<ApplicationRow[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);

  const isApplicant = user?.role === 'applicant';

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await listApplications(undefined, page);
      setData(response.items as ApplicationRow[]);
      setTotal(response.total);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load applications.';
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [page, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRowClick = (row: ApplicationRow) => {
    navigate(`/applications/${row.id}`);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Applications</h1>
          <p className="mt-1 text-sm text-neutral-500">
            View and manage grant applications.
          </p>
        </div>
        {isApplicant && (
          <Button onClick={() => navigate('/applications/draft')}>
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
            New Application
          </Button>
        )}
      </div>

      <Card>
        <DataTable<ApplicationRow>
          data={data}
          columns={columns}
          isLoading={isLoading}
          searchable
          searchPlaceholder="Search applications…"
          onRowClick={handleRowClick}
          emptyMessage="No applications found."
          errorMessage={errorMessage || undefined}
          onRetry={fetchData}
          pagination={{
            page,
            pageSize: PAGE_SIZE,
            total,
            onPageChange: handlePageChange,
          }}
        />
      </Card>
    </div>
  );
};

export default ApplicationList;
