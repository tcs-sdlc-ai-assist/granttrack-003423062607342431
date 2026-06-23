import React, { useState, useEffect, useCallback, useRef } from 'react';
import clsx from 'clsx';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { StatusBadge } from '@/components/StatusBadge';
import { EmptyState } from '@/components/EmptyState';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { Alert } from '@/components/Alert';
import { generateExport, getExportStatus } from '@/api/exports';
import { listCycles } from '@/api/grantCycles';
import type { DataExport, ExportType, ExportStatus } from '@/types/export';
import type { GrantCycle } from '@/types/grantCycle';

/* ------------------------------------------------------------------ */
/*  SVG icon helpers (inline, stroke-based, 24×24, aria-hidden)       */
/* ------------------------------------------------------------------ */

const DownloadIcon: React.FC = () => (
  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);

const ExportIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

const ALLOWED_ROLES = ['program_manager', 'compliance_officer'] as const;

const EXPORT_TYPE_OPTIONS: { value: ExportType; label: string; description: string }[] = [
  {
    value: 'audit',
    label: 'Audit Report',
    description: 'Comprehensive audit trail of all grant activities for the selected cycle.',
  },
  {
    value: 'board_packet',
    label: 'Board Packet',
    description: 'Summary packet for board review including awards, budgets, and outcomes.',
  },
];

const POLL_INTERVAL_MS = 3000;

const statusDescriptions: Record<ExportStatus, string> = {
  queued: 'Your export request is queued and will begin processing shortly.',
  processing: 'Your export is being generated. This may take a few moments.',
  completed: 'Your export is ready for download.',
  failed: 'Export generation failed. Please try again.',
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

const formatDate = (iso: string): string => {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

const DataExportPage: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();

  /* Cycles */
  const [cycles, setCycles] = useState<GrantCycle[]>([]);
  const [cyclesLoading, setCyclesLoading] = useState<boolean>(true);
  const [cyclesError, setCyclesError] = useState<string | null>(null);

  /* Form state */
  const [selectedCycleId, setSelectedCycleId] = useState<string>('');
  const [exportType, setExportType] = useState<ExportType>('audit');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  /* Current export tracking */
  const [currentExport, setCurrentExport] = useState<DataExport | null>(null);
  const [recentExports, setRecentExports] = useState<DataExport[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /* ---------------------------------------------------------------- */
  /*  Authorization check                                             */
  /* ---------------------------------------------------------------- */

  const isAuthorized = user && (ALLOWED_ROLES as readonly string[]).includes(user.role);

  /* ---------------------------------------------------------------- */
  /*  Fetch cycles                                                    */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!isAuthorized) return;

    const fetchCycles = async () => {
      setCyclesLoading(true);
      setCyclesError(null);
      try {
        const res = await listCycles(1, 100);
        setCycles(res.items);
        if (res.items.length > 0) {
          setSelectedCycleId(res.items[0].id);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load grant cycles';
        setCyclesError(message);
      } finally {
        setCyclesLoading(false);
      }
    };

    fetchCycles();
  }, [isAuthorized]);

  /* ---------------------------------------------------------------- */
  /*  Poll export status                                              */
  /* ---------------------------------------------------------------- */

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const startPolling = useCallback(
    (exportId: string) => {
      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const updated = await getExportStatus(exportId);
          setCurrentExport(updated);

          if (updated.status === 'completed' || updated.status === 'failed') {
            stopPolling();
            if (updated.status === 'completed') {
              toast.success('Export completed successfully!');
              setRecentExports((prev) => {
                const filtered = prev.filter((e) => e.id !== updated.id);
                return [updated, ...filtered].slice(0, 10);
              });
            } else {
              toast.error('Export generation failed. Please try again.');
            }
          }
        } catch {
          stopPolling();
        }
      }, POLL_INTERVAL_MS);
    },
    [stopPolling, toast],
  );

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  /* ---------------------------------------------------------------- */
  /*  Generate export                                                 */
  /* ---------------------------------------------------------------- */

  const handleGenerate = useCallback(async () => {
    if (!selectedCycleId) {
      toast.warning('Please select a grant cycle.');
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generateExport({
        cycle_id: selectedCycleId,
        export_type: exportType,
      });
      setCurrentExport(result);
      toast.info('Export request submitted.');

      if (result.status === 'queued' || result.status === 'processing') {
        startPolling(result.id);
      } else if (result.status === 'completed') {
        toast.success('Export completed successfully!');
        setRecentExports((prev) => {
          const filtered = prev.filter((e) => e.id !== result.id);
          return [result, ...filtered].slice(0, 10);
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate export';
      toast.error(message);
    } finally {
      setIsGenerating(false);
    }
  }, [selectedCycleId, exportType, startPolling, toast]);

  /* ---------------------------------------------------------------- */
  /*  Unauthorized                                                    */
  /* ---------------------------------------------------------------- */

  if (!isAuthorized) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-neutral-900">Data Export</h1>
        <Alert variant="error" title="Access Denied">
          You do not have permission to access data exports. This feature is available to Program Managers and Compliance Officers only.
        </Alert>
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  /*  Render                                                          */
  /* ---------------------------------------------------------------- */

  const selectedCycle = cycles.find((c) => c.id === selectedCycleId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary-50 text-primary-600">
          <ExportIcon />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Data Export</h1>
          <p className="text-sm text-neutral-500">Generate audit reports and board packets for grant cycles.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card
            header={
              <h2 className="text-lg font-semibold text-neutral-900">Generate Export</h2>
            }
          >
            {cyclesLoading && (
              <div className="flex items-center justify-center py-8">
                <LoadingSpinner size="md" />
              </div>
            )}

            {!cyclesLoading && cyclesError && (
              <Alert variant="error" title="Failed to load cycles">
                {cyclesError}
              </Alert>
            )}

            {!cyclesLoading && !cyclesError && cycles.length === 0 && (
              <EmptyState
                title="No grant cycles available"
                description="Create a grant cycle first before generating exports."
              />
            )}

            {!cyclesLoading && !cyclesError && cycles.length > 0 && (
              <form
                onSubmit={(e: React.FormEvent) => {
                  e.preventDefault();
                  handleGenerate();
                }}
                className="space-y-6"
              >
                {/* Cycle selector */}
                <div>
                  <label
                    htmlFor="export-cycle"
                    className="block text-sm font-medium text-neutral-700 mb-1.5"
                  >
                    Grant Cycle <span className="text-error" aria-hidden="true">*</span>
                  </label>
                  <select
                    id="export-cycle"
                    value={selectedCycleId}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                      setSelectedCycleId(e.target.value)
                    }
                    aria-required="true"
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 focus:outline-none transition-colors"
                  >
                    {cycles.map((cycle) => (
                      <option key={cycle.id} value={cycle.id}>
                        {cycle.name} ({new Date(cycle.start_date).toLocaleDateString()} – {new Date(cycle.end_date).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Export type radio */}
                <fieldset>
                  <legend className="block text-sm font-medium text-neutral-700 mb-3">
                    Export Type <span className="text-error" aria-hidden="true">*</span>
                  </legend>
                  <div className="space-y-3">
                    {EXPORT_TYPE_OPTIONS.map((option) => (
                      <label
                        key={option.value}
                        className={clsx(
                          'flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-all',
                          exportType === option.value
                            ? 'border-primary-500 bg-primary-50/50 ring-2 ring-primary-500/20'
                            : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50',
                        )}
                      >
                        <input
                          type="radio"
                          name="export_type"
                          value={option.value}
                          checked={exportType === option.value}
                          onChange={() => setExportType(option.value)}
                          className="mt-0.5 h-4 w-4 text-primary-600 border-neutral-300 focus:ring-primary-500"
                        />
                        <div>
                          <span className="block text-sm font-medium text-neutral-900">
                            {option.label}
                          </span>
                          <span className="block text-xs text-neutral-500 mt-0.5">
                            {option.description}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {/* Submit */}
                <div className="flex items-center gap-3 pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={isGenerating}
                    disabled={!selectedCycleId || isGenerating}
                  >
                    <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                    </svg>
                    Generate Export
                  </Button>
                </div>
              </form>
            )}
          </Card>

          {/* Current export status */}
          {currentExport && (
            <Card
              header={
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-neutral-900">Export Status</h2>
                  <StatusBadge status={currentExport.status} />
                </div>
              }
            >
              <div className="space-y-4">
                <p className="text-sm text-neutral-600">
                  {statusDescriptions[currentExport.status]}
                </p>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="font-medium text-neutral-500">Export Type</dt>
                    <dd className="mt-0.5 text-neutral-900 capitalize">
                      {currentExport.export_type.replace(/_/g, ' ')}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-neutral-500">Requested</dt>
                    <dd className="mt-0.5 text-neutral-900">
                      {formatDate(currentExport.created_at)}
                    </dd>
                  </div>
                  {currentExport.generated_at && (
                    <div>
                      <dt className="font-medium text-neutral-500">Completed</dt>
                      <dd className="mt-0.5 text-neutral-900">
                        {formatDate(currentExport.generated_at)}
                      </dd>
                    </div>
                  )}
                </dl>

                {/* Progress indicator for queued/processing */}
                {(currentExport.status === 'queued' || currentExport.status === 'processing') && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-info-light">
                    <LoadingSpinner size="sm" />
                    <span className="text-sm text-info font-medium">
                      {currentExport.status === 'queued' ? 'Waiting in queue…' : 'Generating export…'}
                    </span>
                  </div>
                )}

                {/* Download link */}
                {currentExport.status === 'completed' && currentExport.download_url && (
                  <a
                    href={currentExport.download_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-success text-white text-sm font-medium shadow-card hover:shadow-card-hover transition-all focus:outline-none focus:ring-2 focus:ring-success focus:ring-offset-2"
                  >
                    <DownloadIcon />
                    Download Export
                  </a>
                )}

                {/* Retry on failure */}
                {currentExport.status === 'failed' && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleGenerate}
                    isLoading={isGenerating}
                  >
                    Retry Export
                  </Button>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Right column: Recent exports */}
        <div className="space-y-6">
          <Card
            header={
              <h2 className="text-lg font-semibold text-neutral-900">Recent Exports</h2>
            }
          >
            {recentExports.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-neutral-400 mb-2">
                  <svg className="h-10 w-10 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                </div>
                <p className="text-sm text-neutral-500">No recent exports</p>
                <p className="text-xs text-neutral-400 mt-1">
                  Generated exports will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-neutral-200 -mx-6 -my-6" role="list">
                {recentExports.map((exp) => {
                  const cycle = cycles.find((c) => c.id === exp.cycle_id);
                  return (
                    <li key={exp.id} className="px-6 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-neutral-900 truncate capitalize">
                            {exp.export_type.replace(/_/g, ' ')}
                          </p>
                          {cycle && (
                            <p className="text-xs text-neutral-500 truncate mt-0.5">
                              {cycle.name}
                            </p>
                          )}
                          <p className="text-xs text-neutral-400 mt-0.5">
                            {formatDate(exp.created_at)}
                          </p>
                        </div>
                        <div className="flex-shrink-0 flex flex-col items-end gap-2">
                          <StatusBadge status={exp.status} />
                          {exp.status === 'completed' && exp.download_url && (
                            <a
                              href={exp.download_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 rounded"
                            >
                              <svg className="h-3.5 w-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                              </svg>
                              Download
                            </a>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default DataExportPage;
