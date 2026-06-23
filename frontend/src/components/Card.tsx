import React from 'react';
import clsx from 'clsx';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  header?: React.ReactNode;
  footer?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  header,
  footer,
}) => {
  return (
    <div className={clsx('bg-white rounded-xl shadow-card p-6 hover:shadow-card-hover transition-shadow', className)}>
      {header && (
        <div className="mb-4 pb-4 border-b border-neutral-200">{header}</div>
      )}
      <div>{children}</div>
      {footer && (
        <div className="mt-4 pt-4 border-t border-neutral-200">{footer}</div>
      )}
    </div>
  );
};
