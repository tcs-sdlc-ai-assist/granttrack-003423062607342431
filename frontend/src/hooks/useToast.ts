import { useContext, useMemo } from 'react';
import { ToastContext } from '@/contexts/ToastContext';
import type { ToastContextType } from '@/contexts/ToastContext';

interface UseToastReturn extends ToastContextType {
  success: (message: string, duration?: number) => void;
  error: (message: string, duration?: number) => void;
  warning: (message: string, duration?: number) => void;
  info: (message: string, duration?: number) => void;
}

export function useToast(): UseToastReturn {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast must be used within a <ToastProvider>');
  }

  const helpers = useMemo(
    () => ({
      success: (message: string, duration?: number) =>
        context.addToast('success', message, duration),
      error: (message: string, duration?: number) =>
        context.addToast('error', message, duration),
      warning: (message: string, duration?: number) =>
        context.addToast('warning', message, duration),
      info: (message: string, duration?: number) =>
        context.addToast('info', message, duration),
    }),
    [context]
  );

  return {
    addToast: context.addToast,
    removeToast: context.removeToast,
    ...helpers,
  };
}
