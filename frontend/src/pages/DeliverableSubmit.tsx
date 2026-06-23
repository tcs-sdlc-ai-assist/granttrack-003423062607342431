import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { submitDeliverable } from '@/api/compliance';
import type { DeliverableSubmitRequest } from '@/types/compliance';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { FormField } from '@/components/FormField';
import { EmptyState } from '@/components/EmptyState';

/* ------------------------------------------------------------------ */
/*  Deliverable type options                                           */
/* ------------------------------------------------------------------ */

const DELIVERABLE_TYPE_OPTIONS = [
  { value: 'report', label: 'Report' },
  { value: 'milestone', label: 'Milestone' },
  { value: 'financial_report', label: 'Financial Report' },
];

/* ------------------------------------------------------------------ */
/*  Form validation                                                    */
/* ------------------------------------------------------------------ */

interface FormErrors {
  deliverable_type?: string;
  description?: string;
  attachment_url?: string;
}

function validateForm(data: DeliverableSubmitRequest): FormErrors {
  const errors: FormErrors = {};

  if (!data.deliverable_type) {
    errors.deliverable_type = 'Deliverable type is required.';
  }

  if (!data.description.trim()) {
    errors.description = 'Description is required.';
  } else if (data.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters.';
  }

  if (!data.attachment_url.trim()) {
    errors.attachment_url = 'Attachment URL is required.';
  } else {
    try {
      new URL(data.attachment_url.trim());
    } catch {
      errors.attachment_url = 'Please enter a valid URL.';
    }
  }

  return errors;
}

/* ------------------------------------------------------------------ */
/*  DeliverableSubmit page                                             */
/* ------------------------------------------------------------------ */

const DeliverableSubmit: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<DeliverableSubmitRequest>({
    deliverable_type: '',
    description: '',
    attachment_url: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const hasAccess = user && user.role === 'applicant';

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    },
    [],
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      const validationErrors = validateForm(formData);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }

      setIsSubmitting(true);

      try {
        await submitDeliverable({
          deliverable_type: formData.deliverable_type,
          description: formData.description.trim(),
          attachment_url: formData.attachment_url.trim(),
        });
        toast.success('Deliverable submitted successfully!');
        navigate(-1);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to submit deliverable.';
        toast.error(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [formData, toast, navigate],
  );

  const handleCancel = useCallback(() => {
    navigate(-1);
  }, [navigate]);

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
          description="Only grantees (applicants) can submit deliverables."
        />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Submit Deliverable</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Submit a new deliverable for compliance review.
        </p>
      </div>

      {/* Form */}
      <Card>
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <FormField
            label="Deliverable Type"
            name="deliverable_type"
            type="select"
            value={formData.deliverable_type}
            onChange={handleChange}
            options={DELIVERABLE_TYPE_OPTIONS}
            placeholder="Select a type"
            required
            error={errors.deliverable_type}
          />

          <FormField
            label="Description"
            name="description"
            type="textarea"
            value={formData.description}
            onChange={handleChange}
            placeholder="Describe the deliverable in detail…"
            rows={5}
            required
            error={errors.description}
          />

          <FormField
            label="Attachment URL"
            name="attachment_url"
            type="text"
            value={formData.attachment_url}
            onChange={handleChange}
            placeholder="https://example.com/document.pdf"
            required
            error={errors.attachment_url}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-200">
            <Button variant="outline" type="button" onClick={handleCancel} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSubmitting} disabled={isSubmitting}>
              Submit Deliverable
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default DeliverableSubmit;
