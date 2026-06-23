import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { FormField } from '@/components/FormField';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { saveDraft, submitApplication } from '@/api/applications';
import { listCycles } from '@/api/grantCycles';
import type { GrantCycle } from '@/types/grantCycle';

const AUTOSAVE_DELAY = 2000;

const ApplicationDraft: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [cycles, setCycles] = useState<GrantCycle[]>([]);
  const [cyclesLoading, setCyclesLoading] = useState<boolean>(true);
  const [cyclesError, setCyclesError] = useState<string>('');

  const [selectedCycleId, setSelectedCycleId] = useState<string>('');
  const [applicationDataJson, setApplicationDataJson] = useState<string>('{}');
  const [attachmentsJson, setAttachmentsJson] = useState<string>('{}');
  const [applicationDataError, setApplicationDataError] = useState<string>('');
  const [attachmentsError, setAttachmentsError] = useState<string>('');

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [savedApplicationId, setSavedApplicationId] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState<boolean>(false);
  const [lastSavedAt, setLastSavedAt] = useState<string>('');

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasMountedRef = useRef<boolean>(false);

  // Fetch available grant cycles
  useEffect(() => {
    const fetchCycles = async () => {
      setCyclesLoading(true);
      setCyclesError('');
      try {
        const response = await listCycles(1, 100);
        setCycles(response.items);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to load grant cycles.';
        setCyclesError(message);
        toast.error(message);
      } finally {
        setCyclesLoading(false);
      }
    };

    fetchCycles();
  }, [toast]);

  const validateJson = (value: string): boolean => {
    try {
      JSON.parse(value);
      return true;
    } catch {
      return false;
    }
  };

  const performSave = useCallback(async () => {
    if (!user || !selectedCycleId) return;

    if (!validateJson(applicationDataJson)) {
      setApplicationDataError('Invalid JSON');
      return;
    }
    setApplicationDataError('');

    if (!validateJson(attachmentsJson)) {
      setAttachmentsError('Invalid JSON');
      return;
    }
    setAttachmentsError('');

    setIsSaving(true);
    try {
      const result = await saveDraft({
        applicant_id: user.id,
        cycle_id: selectedCycleId,
        application_data: JSON.parse(applicationDataJson) as Record<string, unknown>,
        attachments: JSON.parse(attachmentsJson) as Record<string, unknown>,
      });
      setSavedApplicationId(result.id);
      setLastSavedAt(new Date().toLocaleTimeString());
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to save draft.';
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }, [user, selectedCycleId, applicationDataJson, attachmentsJson, toast]);

  // Auto-save on changes (debounced)
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    if (!selectedCycleId) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      performSave();
    }, AUTOSAVE_DELAY);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [applicationDataJson, attachmentsJson, selectedCycleId, performSave]);

  const handleManualSave = () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    performSave();
  };

  const handleSubmit = async () => {
    if (!savedApplicationId) {
      toast.warning('Please save the draft first before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      await submitApplication({ application_id: savedApplicationId });
      toast.success('Application submitted successfully!');
      navigate('/applications');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to submit application.';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCycleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setSelectedCycleId(e.target.value);
    setSavedApplicationId(null);
    setLastSavedAt('');
  };

  const handleApplicationDataChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const val = e.target.value;
    setApplicationDataJson(val);
    if (validateJson(val)) {
      setApplicationDataError('');
    } else {
      setApplicationDataError('Invalid JSON format');
    }
  };

  const handleAttachmentsChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const val = e.target.value;
    setAttachmentsJson(val);
    if (validateJson(val)) {
      setAttachmentsError('');
    } else {
      setAttachmentsError('Invalid JSON format');
    }
  };

  const selectedCycle = cycles.find((c) => c.id === selectedCycleId);

  if (cyclesLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (cyclesError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-neutral-900">New Application</h1>
        <Card>
          <div className="text-center py-12">
            <p className="text-sm text-error mb-4">{cyclesError}</p>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const canSubmit =
    !!savedApplicationId &&
    !!selectedCycleId &&
    !applicationDataError &&
    !attachmentsError &&
    !isSaving;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">New Application</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Create and submit a grant application.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate('/applications')}>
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
              d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
            />
          </svg>
          Back
        </Button>
      </div>

      <Card>
        <div className="space-y-6">
          {/* Grant Cycle Selection */}
          <FormField
            label="Grant Cycle"
            name="cycle_id"
            type="select"
            value={selectedCycleId}
            onChange={handleCycleChange}
            required
            placeholder="Select a grant cycle"
            options={cycles.map((c) => ({
              value: c.id,
              label: c.name,
            }))}
          />

          {/* Form Schema Info */}
          {selectedCycle && (
            <div className="rounded-lg bg-neutral-50 p-4 border border-neutral-200">
              <h3 className="text-sm font-medium text-neutral-700 mb-2">
                Cycle Form Schema
              </h3>
              <pre className="text-xs text-neutral-600 overflow-x-auto max-h-40">
                {JSON.stringify(selectedCycle.form_schema, null, 2)}
              </pre>
            </div>
          )}

          {/* Application Data */}
          <FormField
            label="Application Data (JSON)"
            name="application_data"
            type="textarea"
            value={applicationDataJson}
            onChange={handleApplicationDataChange}
            error={applicationDataError}
            required
            rows={10}
            placeholder='{"field": "value"}'
          />

          {/* Attachments */}
          <FormField
            label="Attachments (JSON)"
            name="attachments"
            type="textarea"
            value={attachmentsJson}
            onChange={handleAttachmentsChange}
            error={attachmentsError}
            rows={6}
            placeholder='{"documents": []}'
          />

          {/* Auto-save indicator */}
          {lastSavedAt && (
            <p className="text-xs text-neutral-500" aria-live="polite">
              {isSaving ? 'Saving…' : `Last saved at ${lastSavedAt}`}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-200">
            <Button
              variant="outline"
              onClick={() => navigate('/applications')}
            >
              Cancel
            </Button>
            <Button
              variant="secondary"
              onClick={handleManualSave}
              isLoading={isSaving}
              disabled={!selectedCycleId || isSaving}
            >
              Save Draft
            </Button>
            <Button
              variant="primary"
              onClick={() => setShowConfirm(true)}
              disabled={!canSubmit || isSubmitting}
              isLoading={isSubmitting}
            >
              Submit Application
            </Button>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleSubmit}
        title="Submit Application"
        message="Are you sure you want to submit this application? Once submitted, you will not be able to edit it."
        confirmLabel="Submit"
        cancelLabel="Cancel"
        variant="primary"
      />
    </div>
  );
};

export default ApplicationDraft;
