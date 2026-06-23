import React, { useEffect, useState } from 'react';
import clsx from 'clsx';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  id: string;
  variant: ToastVariant;
  message: string;
  onDismiss: (id: string) => void;
}

const variantStyles: Record<ToastVariant, { container: string; border: string; icon: string }> = {
  success: {
    container: 'bg-success-light text-green-800',
    border: 'border-l-4 border-success',
    icon: 'text-success',
  },
  error: {
    container: 'bg-error-light text-red-800',
    border: 'border-l-4 border-error',
    icon: 'text-error',
  },
  warning: {
    container: 'bg-warning-light text-amber-800',
    border: 'border-l-4 border-warning',
    icon: 'text-warning',
  },
  info: {
    container: 'bg-info-light text-blue-800',
    border: 'border-l-4 border-info',
    icon: 'text-info',
  },
};

const variantIcons: Record<ToastVariant, React.ReactNode> = {
  success: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  error: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  ),
  warning: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  info: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
};

export const Toast: React.FC<ToastProps> = ({ id, variant, message, onDismiss }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setVisible(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(() => {
      onDismiss(id);
    }, 200);
  };

  const styles = variantStyles[variant];

  return (
    <div
      role="status"
      className={clsx(
        'flex items-start gap-3 w-80 rounded-lg shadow-lg p-4 transition-transform duration-200 ease-in-out',
        styles.container,
        styles.border,
        visible ? 'translate-x-0' : 'translate-x-full'
      )}
    >
      <span className={clsx('flex-shrink-0 mt-0.5', styles.icon)}>
        {variantIcons[variant]}
      </span>
      <p className="flex-1 text-sm font-medium leading-5">{message}</p>
      <button
        type="button"
        onClick={handleDismiss}
        className="flex-shrink-0 rounded-md p-1 hover:bg-black/10 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary-500 transition-colors"
        aria-label="Dismiss notification"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
};
