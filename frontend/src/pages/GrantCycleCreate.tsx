import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/useToast';
import { FormField } from '@/components/FormField';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { createCycle } from '@/api/grantCycles';
import type { GrantCycleCreate as GrantCycleCreatePayload } from '@/types/grantCycle';

const STEPS = [
  'Basic Info',
  'Eligibility Criteria',
  'Form Schema',
  'Scoring Rubric',
  'Budget Template',
  'Attachment Rules',
] as const;

interface StepErrors {
  name?: string;
  start_date?: string;
  end_date?: string;
  eligibility_criteria?: string;
  form_schema?: string;
  scoring_rubric?: string;
  budget_template?: string;
  attachment_rules?: string;
}

function isValidJson(value: string): boolean {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

const GrantCycleCreate: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errors, setErrors] = useState<StepErrors>({});

  const [name, setName] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [eligibilityCriteria, setEligibilityCriteria] = useState<string>('{}');
  const [formSchema, setFormSchema] = useState<string>('{}');
  const [scoringRubric, setScoringRubric] = useState<string>('{}');
  const [budgetTemplate, setBudgetTemplate] = useState<string>('{}');
  const [attachmentRules, setAttachmentRules] = useState<string>('{}');

  const validateStep = (step: number): boolean => {
    const newErrors: StepErrors = {};

    switch (step) {
      case 0: {
        if (!name.trim()) newErrors.name = 'Name is required.';
        if (!startDate) newErrors.start_date = 'Start date is required.';
        if (!endDate) newErrors.end_date = 'End date is required.';
        if (startDate && endDate && new Date(startDate) >= new Date(endDate)) {
          newErrors.end_date = 'End date must be after start date.';
        }
        break;
      }
      case 1: {
        if (!isValidJson(eligibilityCriteria)) {
          newErrors.eligibility_criteria = 'Must be valid JSON.';
        }
        break;
      }
      case 2: {
        if (!isValidJson(formSchema)) {
          newErrors.form_schema = 'Must be valid JSON.';
        }
        break;
      }
      case 3: {
        if (!isValidJson(scoringRubric)) {
          newErrors.scoring_rubric = 'Must be valid JSON.';
        }
        break;
      }
      case 4: {
        if (!isValidJson(budgetTemplate)) {
          newErrors.budget_template = 'Must be valid JSON.';
        }
        break;
      }
      case 5: {
        if (!isValidJson(attachmentRules)) {
          newErrors.attachment_rules = 'Must be valid JSON.';
        }
        break;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    setCurrentStep((prev) => Math.min(prev + 1, STEPS.length - 1));
  };

  const handleBack = () => {
    setErrors({});
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    setIsSubmitting(true);
    try {
      const payload: GrantCycleCreatePayload = {
        name: name.trim(),
        start_date: startDate,
        end_date: endDate,
        eligibility_criteria: JSON.parse(eligibilityCriteria),
        form_schema: JSON.parse(formSchema),
        scoring_rubric: JSON.parse(scoringRubric),
        budget_template: JSON.parse(budgetTemplate),
        attachment_rules: JSON.parse(attachmentRules),
      };

      await createCycle(payload);
      toast.success('Grant cycle created successfully!');
      navigate('/grant-cycles');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to create grant cycle.';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-4">
            <FormField
              label="Cycle Name"
              name="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              required
              placeholder="e.g. FY2025 Community Development"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Start Date"
                name="start_date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                error={errors.start_date}
                required
              />
              <FormField
                label="End Date"
                name="end_date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                error={errors.end_date}
                required
              />
            </div>
          </div>
        );
      case 1:
        return (
          <FormField
            label="Eligibility Criteria (JSON)"
            name="eligibility_criteria"
            type="textarea"
            value={eligibilityCriteria}
            onChange={(e) => setEligibilityCriteria(e.target.value)}
            error={errors.eligibility_criteria}
            rows={12}
            placeholder='{"min_years_operation": 2, "eligible_types": ["nonprofit", "government"]}'
          />
        );
      case 2:
        return (
          <FormField
            label="Form Schema (JSON)"
            name="form_schema"
            type="textarea"
            value={formSchema}
            onChange={(e) => setFormSchema(e.target.value)}
            error={errors.form_schema}
            rows={12}
            placeholder='{"fields": [{"name": "project_title", "type": "text", "required": true}]}'
          />
        );
      case 3:
        return (
          <FormField
            label="Scoring Rubric (JSON)"
            name="scoring_rubric"
            type="textarea"
            value={scoringRubric}
            onChange={(e) => setScoringRubric(e.target.value)}
            error={errors.scoring_rubric}
            rows={12}
            placeholder='{"criteria": [{"name": "Impact", "max_score": 25}]}'
          />
        );
      case 4:
        return (
          <FormField
            label="Budget Template (JSON)"
            name="budget_template"
            type="textarea"
            value={budgetTemplate}
            onChange={(e) => setBudgetTemplate(e.target.value)}
            error={errors.budget_template}
            rows={12}
            placeholder='{"categories": ["Personnel", "Equipment", "Travel"]}'
          />
        );
      case 5:
        return (
          <FormField
            label="Attachment Rules (JSON)"
            name="attachment_rules"
            type="textarea"
            value={attachmentRules}
            onChange={(e) => setAttachmentRules(e.target.value)}
            error={errors.attachment_rules}
            rows={12}
            placeholder='{"max_file_size_mb": 10, "allowed_types": ["pdf", "docx"]}'
          />
        );
      default:
        return null;
    }
  };

  const isLastStep = currentStep === STEPS.length - 1;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">
          Create Grant Cycle
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Complete each step to configure a new grant cycle.
        </p>
      </div>

      {/* Step Indicator */}
      <nav aria-label="Progress">
        <ol className="flex items-center">
          {STEPS.map((stepLabel, idx) => {
            const isCompleted = idx < currentStep;
            const isCurrent = idx === currentStep;

            return (
              <li
                key={stepLabel}
                className="flex items-center"
              >
                <div className="flex flex-col items-center">
                  <div
                    className={
                      'flex items-center justify-center h-8 w-8 rounded-full text-sm font-medium transition-colors ' +
                      (isCompleted
                        ? 'bg-primary-600 text-white'
                        : isCurrent
                          ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-600'
                          : 'bg-neutral-200 text-neutral-500')
                    }
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    {isCompleted ? (
                      <svg
                        className="h-4 w-4"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={3}
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M4.5 12.75l6 6 9-13.5"
                        />
                      </svg>
                    ) : (
                      idx + 1
                    )}
                  </div>
                  <span className="mt-1 text-xs text-neutral-600 whitespace-nowrap hidden sm:block">
                    {stepLabel}
                  </span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div
                    className={
                      'h-0.5 w-8 sm:w-12 mx-1 ' +
                      (idx < currentStep ? 'bg-primary-600' : 'bg-neutral-200')
                    }
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      <Card>
        <h2 className="text-lg font-semibold text-neutral-800 mb-4">
          {STEPS[currentStep]}
        </h2>
        {renderStepContent()}
      </Card>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={currentStep === 0 ? () => navigate('/grant-cycles') : handleBack}
        >
          {currentStep === 0 ? 'Cancel' : 'Back'}
        </Button>

        <div className="flex items-center gap-3">
          {isLastStep ? (
            <Button
              onClick={handleSubmit}
              isLoading={isSubmitting}
              disabled={isSubmitting}
            >
              Submit
            </Button>
          ) : (
            <Button onClick={handleNext}>Next</Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default GrantCycleCreate;
