import React, { useState, useMemo, useCallback } from 'react';
import clsx from 'clsx';
import { SearchBar } from './SearchBar';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { LoadingSpinner } from './LoadingSpinner';

export interface DataTableColumn<T> {
  key: keyof T;
  label: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

export interface DataTablePagination {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  isLoading?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  pagination?: DataTablePagination;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  errorMessage?: string;
  onRetry?: () => void;
}

type SortDirection = 'ascending' | 'descending' | 'none';

const PAGE_SIZE_OPTIONS = [10, 25, 50];

function DataTableInner<T extends Record<string, unknown>>(
  props: DataTableProps<T>
) {
  const {
    data,
    columns,
    isLoading = false,
    searchable = false,
    searchPlaceholder = 'Search…',
    pagination,
    onRowClick,
    emptyMessage = 'No data available',
    errorMessage,
    onRetry,
  } = props;

  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<keyof T | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('none');

  const handleSort = useCallback(
    (key: keyof T) => {
      if (sortKey === key) {
        if (sortDirection === 'ascending') {
          setSortDirection('descending');
        } else if (sortDirection === 'descending') {
          setSortKey(null);
          setSortDirection('none');
        } else {
          setSortDirection('ascending');
        }
      } else {
        setSortKey(key);
        setSortDirection('ascending');
      }
    },
    [sortKey, sortDirection]
  );

  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return data;
    const query = searchQuery.toLowerCase();
    return data.filter((row) =>
      columns.some((col) => {
        const val = row[col.key];
        return val != null && String(val).toLowerCase().includes(query);
      })
    );
  }, [data, searchQuery, columns]);

  const sortedData = useMemo(() => {
    if (!sortKey || sortDirection === 'none') return filteredData;
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      const comparison = String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
      return sortDirection === 'ascending' ? comparison : -comparison;
    });
  }, [filteredData, sortKey, sortDirection]);

  const getAriaSortValue = (key: keyof T): 'ascending' | 'descending' | 'none' | undefined => {
    if (sortKey !== key) return 'none';
    return sortDirection;
  };

  // Error state
  if (errorMessage) {
    return (
      <EmptyState
        icon={
          <svg className="h-12 w-12" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        }
        title="Something went wrong"
        description={errorMessage}
        action={onRetry ? { label: 'Retry', onClick: onRetry } : undefined}
      />
    );
  }

  const totalPages = pagination ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize)) : 1;
  const startItem = pagination ? (pagination.page - 1) * pagination.pageSize + 1 : 1;
  const endItem = pagination
    ? Math.min(pagination.page * pagination.pageSize, pagination.total)
    : sortedData.length;

  return (
    <div>
      {/* Search */}
      {searchable && (
        <div className="mb-4">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={searchPlaceholder}
          />
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-neutral-200">
        <table className="min-w-full divide-y divide-neutral-200">
          <thead className="bg-neutral-50">
            <tr>
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  scope="col"
                  aria-sort={col.sortable ? getAriaSortValue(col.key) : undefined}
                  className={clsx(
                    'px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider',
                    col.sortable && 'cursor-pointer select-none hover:text-neutral-700'
                  )}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {col.sortable && (
                      <span className="inline-flex flex-col" aria-hidden="true">
                        <svg
                          className={clsx(
                            'h-3 w-3 -mb-0.5',
                            sortKey === col.key && sortDirection === 'ascending'
                              ? 'text-primary-600'
                              : 'text-neutral-300'
                          )}
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={3}
                          aria-hidden="true"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                        </svg>
                        <svg
                          className={clsx(
                            'h-3 w-3 -mt-0.5',
                            sortKey === col.key && sortDirection === 'descending'
                              ? 'text-primary-600'
                              : 'text-neutral-300'
                          )}
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={3}
                          aria-hidden="true"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-neutral-200">
            {isLoading &&
              Array.from({ length: 5 }).map((_, rowIdx) => (
                <tr key={`skeleton-${rowIdx}`}>
                  {columns.map((col) => (
                    <td key={String(col.key)} className="px-4 py-3">
                      <div className="h-4 bg-neutral-200 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))}

            {!isLoading &&
              sortedData.map((row, rowIdx) => (
                <tr
                  key={rowIdx}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={clsx(
                    'transition-colors',
                    onRowClick && 'cursor-pointer hover:bg-neutral-50'
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={String(col.key)}
                      className="px-4 py-3 text-sm text-neutral-700 whitespace-nowrap"
                    >
                      {col.render
                        ? col.render(row[col.key], row)
                        : row[col.key] != null
                          ? String(row[col.key])
                          : '—'}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>

        {/* Empty states */}
        {!isLoading && sortedData.length === 0 && data.length > 0 && (
          <EmptyState
            title="No results found"
            description="Try adjusting your search or filter criteria."
          />
        )}

        {!isLoading && sortedData.length === 0 && data.length === 0 && (
          <EmptyState title={emptyMessage} />
        )}
      </div>

      {/* Pagination */}
      {pagination && !isLoading && sortedData.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4">
          <p className="text-sm text-neutral-500">
            Showing{' '}
            <span className="font-medium text-neutral-700">{startItem}</span>
            {' '}–{' '}
            <span className="font-medium text-neutral-700">{endItem}</span>
            {' '}of{' '}
            <span className="font-medium text-neutral-700">{pagination.total}</span>
          </p>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
            >
              Previous
            </Button>

            <span className="text-sm text-neutral-600">
              Page {pagination.page} of {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export const DataTable = DataTableInner as <T extends Record<string, unknown>>(
  props: DataTableProps<T>
) => React.ReactElement | null;
