import React, { useState, useEffect, useCallback } from 'react';
import clsx from 'clsx';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import type { Notification } from '@/types/notification';
import { listNotifications, markRead } from '@/api/notifications';

/* ------------------------------------------------------------------ */
/*  SVG icon helpers (inline, stroke-based, 24×24, aria-hidden)       */
/* ------------------------------------------------------------------ */

const BellIcon: React.FC = () => (
  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
  </svg>
);

const CheckCircleIcon: React.FC = () => (
  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const DocumentIcon: React.FC = () => (
  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
  </svg>
);

const ExclamationIcon: React.FC = () => (
  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
  </svg>
);

const InfoIcon: React.FC = () => (
  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Event-type → icon mapping                                         */
/* ------------------------------------------------------------------ */

const eventTypeIcons: Record<string, React.ReactNode> = {
  application_submitted: <DocumentIcon />,
  application_approved: <CheckCircleIcon />,
  application_rejected: <ExclamationIcon />,
  review_assigned: <DocumentIcon />,
  review_completed: <CheckCircleIcon />,
  award_issued: <CheckCircleIcon />,
  compliance_alert: <ExclamationIcon />,
  export_completed: <DocumentIcon />,
  export_failed: <ExclamationIcon />,
};

const getEventIcon = (eventType: string): React.ReactNode => {
  return eventTypeIcons[eventType] ?? <InfoIcon />;
};

/* ------------------------------------------------------------------ */
/*  Event-type → color mapping                                        */
/* ------------------------------------------------------------------ */

const eventTypeColors: Record<string, string> = {
  application_submitted: 'text-primary-600 bg-primary-50',
  application_approved: 'text-success bg-success-light',
  application_rejected: 'text-error bg-error-light',
  review_assigned: 'text-info bg-info-light',
  review_completed: 'text-success bg-success-light',
  award_issued: 'text-success bg-success-light',
  compliance_alert: 'text-warning bg-warning-light',
  export_completed: 'text-primary-600 bg-primary-50',
  export_failed: 'text-error bg-error-light',
};

const getEventColor = (eventType: string): string => {
  return eventTypeColors[eventType] ?? 'text-neutral-500 bg-neutral-100';
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

const formatTimestamp = (iso: string): string => {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  const diffHr = Math.floor(diffMs / 3_600_000);
  const diffDay = Math.floor(diffMs / 86_400_000);

  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const PAGE_SIZE = 20;

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

const NotificationCenter: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);
  const [markingAllRead, setMarkingAllRead] = useState<boolean>(false);
  const [markingIds, setMarkingIds] = useState<Set<string>>(new Set());

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchNotifications = useCallback(async (targetPage: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await listNotifications(targetPage);
      setNotifications(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load notifications';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(1);
  }, [fetchNotifications]);

  const handleMarkRead = useCallback(
    async (notification: Notification) => {
      if (notification.is_read) return;
      setMarkingIds((prev) => new Set(prev).add(notification.id));
      try {
        const updated = await markRead(notification.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === updated.id ? updated : n)),
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to mark notification as read';
        toast.error(message);
      } finally {
        setMarkingIds((prev) => {
          const next = new Set(prev);
          next.delete(notification.id);
          return next;
        });
      }
    },
    [toast],
  );

  const handleMarkAllRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.is_read);
    if (unread.length === 0) return;

    setMarkingAllRead(true);
    let successCount = 0;
    let failCount = 0;

    for (const n of unread) {
      try {
        const updated = await markRead(n.id);
        setNotifications((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
        successCount += 1;
      } catch {
        failCount += 1;
      }
    }

    if (failCount > 0) {
      toast.warning(`Marked ${successCount} as read, ${failCount} failed`);
    } else {
      toast.success(`Marked ${successCount} notification${successCount !== 1 ? 's' : ''} as read`);
    }

    setMarkingAllRead(false);
  }, [notifications, toast]);

  const handlePageChange = useCallback(
    (newPage: number) => {
      fetchNotifications(newPage);
    },
    [fetchNotifications],
  );

  /* ---------------------------------------------------------------- */
  /*  Render                                                          */
  /* ---------------------------------------------------------------- */

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-neutral-900">Notifications</h1>
          {unreadCount > 0 && !isLoading && (
            <span className="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-2 rounded-full bg-primary-600 text-white text-xs font-semibold">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && !isLoading && (
          <Button
            variant="outline"
            size="sm"
            isLoading={markingAllRead}
            onClick={handleMarkAllRead}
          >
            <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Mark All Read
          </Button>
        )}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-16">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {/* Error */}
      {!isLoading && error && (
        <EmptyState
          icon={
            <svg className="h-12 w-12" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          }
          title="Failed to load notifications"
          description={error}
          action={{ label: 'Retry', onClick: () => fetchNotifications(page) }}
        />
      )}

      {/* Empty state */}
      {!isLoading && !error && notifications.length === 0 && (
        <EmptyState
          icon={
            <svg className="h-12 w-12" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
            </svg>
          }
          title="No notifications"
          description="You're all caught up! New notifications will appear here."
        />
      )}

      {/* Notification list */}
      {!isLoading && !error && notifications.length > 0 && (
        <Card>
          <ul className="divide-y divide-neutral-200 -mx-6 -my-6" role="list">
            {notifications.map((notification) => {
              const isMarking = markingIds.has(notification.id);
              return (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => handleMarkRead(notification)}
                    disabled={isMarking}
                    className={clsx(
                      'w-full flex items-start gap-4 px-6 py-4 text-left transition-colors',
                      'hover:bg-neutral-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500',
                      !notification.is_read && 'bg-primary-50/40',
                    )}
                    aria-label={
                      notification.is_read
                        ? `Read notification: ${notification.message}`
                        : `Unread notification: ${notification.message}. Click to mark as read.`
                    }
                  >
                    {/* Icon */}
                    <div
                      className={clsx(
                        'flex-shrink-0 flex items-center justify-center h-10 w-10 rounded-full',
                        getEventColor(notification.event_type),
                      )}
                    >
                      {getEventIcon(notification.event_type)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p
                        className={clsx(
                          'text-sm',
                          notification.is_read ? 'text-neutral-600' : 'text-neutral-900 font-medium',
                        )}
                      >
                        {notification.message}
                      </p>
                      <p className="text-xs text-neutral-400 mt-1">
                        {formatTimestamp(notification.created_at)}
                      </p>
                    </div>

                    {/* Unread indicator */}
                    {!notification.is_read && (
                      <div className="flex-shrink-0 mt-1.5">
                        <span
                          className="block h-2.5 w-2.5 rounded-full bg-primary-600"
                          aria-label="Unread"
                        />
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {/* Pagination */}
      {!isLoading && !error && total > PAGE_SIZE && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-sm text-neutral-500">
            Showing{' '}
            <span className="font-medium text-neutral-700">
              {(page - 1) * PAGE_SIZE + 1}
            </span>
            {' '}–{' '}
            <span className="font-medium text-neutral-700">
              {Math.min(page * PAGE_SIZE, total)}
            </span>
            {' '}of{' '}
            <span className="font-medium text-neutral-700">{total}</span>
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => handlePageChange(page - 1)}
            >
              Previous
            </Button>
            <span className="text-sm text-neutral-600">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => handlePageChange(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
