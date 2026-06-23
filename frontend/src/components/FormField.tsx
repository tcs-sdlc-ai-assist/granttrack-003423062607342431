import React from 'react';
import clsx from 'clsx';

export interface FormFieldOption {
  value: string;
  label: string;
}

export interface FormFieldProps {
  label: string;
  name: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'date' | 'select' | 'textarea';
  value: string | number;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  error?: string;
  required?: boolean;
  placeholder?: string;
  options?: FormFieldOption[];
  rows?: number;
  disabled?: boolean;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  name,
  type = 'text',
  value,
  onChange,
  error,
  required = false,
  placeholder,
  options = [],
  rows = 4,
  disabled = false,
  className,
}) => {
  const inputId = `field-${name}`;
  const errorId = `${inputId}-error`;
  const hasError = Boolean(error);

  const sharedProps = {
    id: inputId,
    name,
    value,
    onChange,
    disabled,
    placeholder,
    'aria-required': required || undefined,
    'aria-invalid': hasError || undefined,
    'aria-describedby': hasError ? errorId : undefined,
  };

  const renderInput = () => {
    if (type === 'select') {
      return (
        <select
          {...sharedProps}
          value={value}
          onChange={onChange as React.ChangeEventHandler<HTMLSelectElement>}
          className={clsx(
            'w-full',
            hasError && 'border-error focus:ring-error focus:border-error'
          )}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      );
    }

    if (type === 'textarea') {
      return (
        <textarea
          {...sharedProps}
          value={value}
          onChange={onChange as React.ChangeEventHandler<HTMLTextAreaElement>}
          rows={rows}
          className={clsx(
            'w-full',
            hasError && 'border-error focus:ring-error focus:border-error'
          )}
        />
      );
    }

    return (
      <input
        {...sharedProps}
        type={type}
        value={value}
        onChange={onChange as React.ChangeEventHandler<HTMLInputElement>}
        className={clsx(
          'w-full',
          hasError && 'border-error focus:ring-error focus:border-error'
        )}
      />
    );
  };

  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-neutral-700">
        {label}
        {required && <span className="text-error ml-1" aria-hidden="true">*</span>}
      </label>
      {renderInput()}
      {hasError && (
        <p id={errorId} className="text-sm text-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
