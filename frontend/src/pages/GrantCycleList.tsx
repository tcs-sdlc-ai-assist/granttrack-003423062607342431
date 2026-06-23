import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DataTable } from '@/components/DataTable';
import type { DataTableColumn } from '@/components/DataTable';
import { Button } from '@/components/Button';
import { StatusBadge } from '@/components/StatusBadge';
import { Card } from '@/components/Card';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { listCycles } from '@/api/grantCycles';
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
    month: 'short',
    day: 'numeric',
  });
}

type CycleRow = GrantCycle & Record<string, unknown>;

const columns: DataTableColumn<CycleRow>[] = [
  {
    key: 'name',
    label: 'Name',
    sortable: true,
  },
  {
    key: 'start_date',
    label: 'Start Date',
    sortable: true,
    render: (value) => formatDate(String(value ?? '')),
  },
  {
    key: 'end_date',
    label: 'End Date',
    sortable: true,
    render: (value) => formatDate(String(value ?? '')),
  },
  {
    key: 'start_date',
    label: 'Status',
    sortable: false,
    render: (_value, row) => {
      const status = deriveCycleStatus(row.start_date, row.end_date);
      return <StatusBadge status={status} />;
    },
  },
  {
    key: 'created_at',
    label: 'Created',
    sortable: true,
    render: (value) => formatDate(String(value ?? '')),
  },
];

const PAGE_SIZE = 10;

const GrantCycleList: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [data, setData] = useState<CycleRow[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);

  const isProgramManager = user?.role === 'program_manager';

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await listCycles(page, PAGE_SIZE);
      setData(response.items as CycleRow[]);
      setTotal(response.total);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load grant cycles.';
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [page, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRowClick = (row: CycleRow) => {
    navigate(`/grant-cycles/${row.id}`);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Grant Cycles</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Manage and view all grant cycles.
          </p>
        </div>
        {isProgramManager && (
          <Button onClick={() => navigate('/grant-cycles/create')}>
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
            Create Cycle
          </Button>
        )}
      </div>

      <Card>
        <DataTable<CycleRow>
          data={data}
          columns={columns}
          isLoading={isLoading}
          searchable
          searchPlaceholder="Search by name…"
          onRowClick={handleRowClick}
          emptyMessage="No grant cycles found."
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

export default GrantCycleList;
