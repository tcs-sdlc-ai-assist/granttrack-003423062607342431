import React from 'react';
import clsx from 'clsx';

type BadgeVariant = 'neutral' | 'primary' | 'success' | 'info' | 'warning' | 'error' | 'secondary';

export interface StatusBadgeProps {
  status: string;
  variant?: BadgeVariant;
  className?: string;
}

const statusVariantMap: Record<string, BadgeVariant> = {
  draft: 'neutral',
  submitted: 'primary',
  active: 'success',
  resolved: 'info',
  pending: 'warning',
  approved: 'success',
  awarded: 'success',
  rejected: 'error',
  completed: 'success',
  failed: 'error',
  queued: 'info',
  processing: 'info',
  in_review: 'primary',
  closed: 'neutral',
};

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'badge-neutral',
  primary: 'badge-primary',
  success: 'badge-success',
  info: 'badge-info',
  warning: 'badge-warning',
  error: 'badge-error',
  secondary: 'badge-secondary',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  variant,
  className,
}) => {
  const resolvedVariant = variant ?? statusVariantMap[status.toLowerCase()] ?? 'neutral';

  return (
    <span
      className={clsx(variantClasses[resolvedVariant], 'rounded-full', className)}
      role="status"
    >
      {status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ')}
    </span>
  );
};
