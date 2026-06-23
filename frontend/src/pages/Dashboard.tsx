import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card } from '@/components/Card';
import { StatusBadge } from '@/components/StatusBadge';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { listCycles } from '@/api/grantCycles';
import { listApplications } from '@/api/applications';
import type { UserRole } from '@/types/common';

/* ------------------------------------------------------------------ */
/*  SVG icon helpers (inline, stroke-based, 24×24, aria-hidden)       */
/* ------------------------------------------------------------------ */

const CycleIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" />
  </svg>
);

const ApplicationIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
  </svg>
);

const ReviewIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
  </svg>
);

const ChartIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
  </svg>
);

const ShieldIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const ClipboardIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15a2.25 2.25 0 011.65 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 3.98 8.25 4.653 8.25 5.5v.75h7.5v-.75c0-.847-.845-1.52-1.476-1.584-.374-.03-.748-.057-1.124-.08m-5.8 0c-.376.023-.75.05-1.124.08C5.095 3.98 4.25 4.653 4.25 5.5v13.25c0 .621.504 1.125 1.125 1.125h13.25c.621 0 1.125-.504 1.125-1.125V5.5c0-.847-.845-1.52-1.476-1.584-.374-.03-.748-.057-1.124-.08" />
  </svg>
);

const StarIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
  </svg>
);

const UsersIcon: React.FC = () => (
  <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
  </svg>
);

const TrendUpIcon: React.FC = () => (
  <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
  </svg>
);

const TrendDownIcon: React.FC = () => (
  <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6L9 12.75l4.286-4.286a11.948 11.948 0 014.306 6.43l.776 2.898m0 0l3.182-5.511m-3.182 5.51l-5.511-3.181" />
  </svg>
);

const ActivityIcon: React.FC = () => (
  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface KpiCard {
  title: string;
  value: number;
  icon: React.ReactNode;
  trend: { direction: 'up' | 'down'; percentage: number };
  iconBg: string;
  iconColor: string;
}

interface ActivityItem {
  id: string;
  description: string;
  timestamp: string;
  status: string;
}

/* ------------------------------------------------------------------ */
/*  Role-based KPI definitions                                         */
/* ------------------------------------------------------------------ */

function buildKpiCards(
  role: UserRole,
  totalCycles: number,
  totalApplications: number,
  draftCount: number,
  submittedCount: number,
): KpiCard[] {
  const kpiMap: Record<UserRole, KpiCard[]> = {
    program_manager: [
      {
        title: 'Total Cycles',
        value: totalCycles,
        icon: <CycleIcon />,
        trend: { direction: 'up', percentage: 12 },
        iconBg: 'bg-primary-100',
        iconColor: 'text-primary-600',
      },
      {
        title: 'Active Applications',
        value: totalApplications,
        icon: <ApplicationIcon />,
        trend: { direction: 'up', percentage: 8 },
        iconBg: 'bg-secondary-100',
        iconColor: 'text-secondary-600',
      },
      {
        title: 'Pending Reviews',
        value: Math.max(0, submittedCount),
        icon: <ReviewIcon />,
        trend: { direction: 'down', percentage: 3 },
        iconBg: 'bg-warning-light',
        iconColor: 'text-warning',
      },
      {
        title: 'Compliance Rate',
        value: 94,
        icon: <ShieldIcon />,
        trend: { direction: 'up', percentage: 2 },
        iconBg: 'bg-success-light',
        iconColor: 'text-success',
      },
    ],
    reviewer: [
      {
        title: 'Assigned Reviews',
        value: submittedCount,
        icon: <ClipboardIcon />,
        trend: { direction: 'up', percentage: 5 },
        iconBg: 'bg-primary-100',
        iconColor: 'text-primary-600',
      },
      {
        title: 'Pending Scores',
        value: Math.ceil(submittedCount * 0.6),
        icon: <ReviewIcon />,
        trend: { direction: 'down', percentage: 10 },
        iconBg: 'bg-warning-light',
        iconColor: 'text-warning',
      },
      {
        title: 'Completed Reviews',
        value: Math.floor(submittedCount * 0.4),
        icon: <ShieldIcon />,
        trend: { direction: 'up', percentage: 15 },
        iconBg: 'bg-success-light',
        iconColor: 'text-success',
      },
      {
        title: 'Average Score',
        value: 78,
        icon: <StarIcon />,
        trend: { direction: 'up', percentage: 4 },
        iconBg: 'bg-secondary-100',
        iconColor: 'text-secondary-600',
      },
    ],
    applicant: [
      {
        title: 'My Applications',
        value: totalApplications,
        icon: <ApplicationIcon />,
        trend: { direction: 'up', percentage: 20 },
        iconBg: 'bg-primary-100',
        iconColor: 'text-primary-600',
      },
      {
        title: 'Drafts',
        value: draftCount,
        icon: <ClipboardIcon />,
        trend: { direction: 'down', percentage: 5 },
        iconBg: 'bg-neutral-100',
        iconColor: 'text-neutral-600',
      },
      {
        title: 'Submitted',
        value: submittedCount,
        icon: <ReviewIcon />,
        trend: { direction: 'up', percentage: 33 },
        iconBg: 'bg-info-light',
        iconColor: 'text-info',
      },
      {
        title: 'Awarded',
        value: 0,
        icon: <StarIcon />,
        trend: { direction: 'up', percentage: 0 },
        iconBg: 'bg-success-light',
        iconColor: 'text-success',
      },
    ],
    compliance_officer: [
      {
        title: 'Total Grantees',
        value: totalApplications,
        icon: <UsersIcon />,
        trend: { direction: 'up', percentage: 7 },
        iconBg: 'bg-primary-100',
        iconColor: 'text-primary-600',
      },
      {
        title: 'Compliant',
        value: Math.floor(totalApplications * 0.75),
        icon: <ShieldIcon />,
        trend: { direction: 'up', percentage: 3 },
        iconBg: 'bg-success-light',
        iconColor: 'text-success',
      },
      {
        title: 'Non-Compliant',
        value: Math.ceil(totalApplications * 0.1),
        icon: <ReviewIcon />,
        trend: { direction: 'down', percentage: 2 },
        iconBg: 'bg-error-light',
        iconColor: 'text-error',
      },
      {
        title: 'Pending Deliverables',
        value: Math.ceil(totalApplications * 0.15),
        icon: <ClipboardIcon />,
        trend: { direction: 'up', percentage: 5 },
        iconBg: 'bg-warning-light',
        iconColor: 'text-warning',
      },
    ],
  };

  return kpiMap[role];
}

/* ------------------------------------------------------------------ */
/*  Mock recent activity                                               */
/* ------------------------------------------------------------------ */

const recentActivityByRole: Record<UserRole, ActivityItem[]> = {
  program_manager: [
    { id: '1', description: 'New grant cycle "FY2026 Community Health" created', timestamp: '2 hours ago', status: 'active' },
    { id: '2', description: 'Application #1042 submitted by Jane Doe', timestamp: '4 hours ago', status: 'submitted' },
    { id: '3', description: 'Review completed for Application #1038', timestamp: '6 hours ago', status: 'completed' },
    { id: '4', description: 'Budget amendment requested for Cycle #7', timestamp: '1 day ago', status: 'pending' },
    { id: '5', description: 'Compliance report generated for Q1 2026', timestamp: '2 days ago', status: 'completed' },
  ],
  reviewer: [
    { id: '1', description: 'New review assigned: Application #1042', timestamp: '1 hour ago', status: 'pending' },
    { id: '2', description: 'Score submitted for Application #1039', timestamp: '3 hours ago', status: 'completed' },
    { id: '3', description: 'Review deadline approaching for Application #1035', timestamp: '5 hours ago', status: 'in_review' },
    { id: '4', description: 'Feedback requested on Application #1033', timestamp: '1 day ago', status: 'pending' },
    { id: '5', description: 'Review batch #12 completed', timestamp: '2 days ago', status: 'completed' },
  ],
  applicant: [
    { id: '1', description: 'Application #1042 submitted successfully', timestamp: '2 hours ago', status: 'submitted' },
    { id: '2', description: 'Draft saved for "Community Outreach" cycle', timestamp: '5 hours ago', status: 'draft' },
    { id: '3', description: 'New grant cycle "FY2026 Education" is open', timestamp: '1 day ago', status: 'active' },
    { id: '4', description: 'Application #1030 moved to review', timestamp: '3 days ago', status: 'in_review' },
    { id: '5', description: 'Feedback received on Application #1025', timestamp: '5 days ago', status: 'completed' },
  ],
  compliance_officer: [
    { id: '1', description: 'Deliverable report overdue for Grantee #204', timestamp: '1 hour ago', status: 'failed' },
    { id: '2', description: 'Compliance check passed for Grantee #198', timestamp: '3 hours ago', status: 'approved' },
    { id: '3', description: 'Audit flag raised on expenditure report #87', timestamp: '6 hours ago', status: 'pending' },
    { id: '4', description: 'Quarterly compliance summary generated', timestamp: '1 day ago', status: 'completed' },
    { id: '5', description: 'New grantee onboarded: Organization ABC', timestamp: '2 days ago', status: 'active' },
  ],
};

/* ------------------------------------------------------------------ */
/*  Skeleton loader                                                    */
/* ------------------------------------------------------------------ */

const SkeletonCard: React.FC = () => (
  <div className="bg-white rounded-xl shadow-card p-6">
    <div className="flex items-center gap-4">
      <div className="h-12 w-12 animate-pulse bg-neutral-200 rounded-lg" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-24 animate-pulse bg-neutral-200 rounded" />
        <div className="h-7 w-16 animate-pulse bg-neutral-200 rounded" />
      </div>
    </div>
    <div className="mt-4 h-4 w-20 animate-pulse bg-neutral-200 rounded" />
  </div>
);

const SkeletonActivity: React.FC = () => (
  <div className="flex items-center gap-3 py-3">
    <div className="h-8 w-8 animate-pulse bg-neutral-200 rounded-full" />
    <div className="flex-1 space-y-1.5">
      <div className="h-4 w-3/4 animate-pulse bg-neutral-200 rounded" />
      <div className="h-3 w-20 animate-pulse bg-neutral-200 rounded" />
    </div>
    <div className="h-5 w-16 animate-pulse bg-neutral-200 rounded-full" />
  </div>
);

/* ------------------------------------------------------------------ */
/*  Gauge SVG chart for compliance / score overview                    */
/* ------------------------------------------------------------------ */

interface GaugeProps {
  value: number;
  max: number;
  label: string;
}

const Gauge: React.FC<GaugeProps> = ({ value, max, label }) => {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="8" className="text-neutral-200" />
        <circle
          cx="50"
          cy="50"
          r="40"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-primary-600 transition-all duration-700"
        />
      </svg>
      <span className="mt-2 text-2xl font-bold text-neutral-800">{pct}%</span>
      <span className="text-sm text-neutral-500">{label}</span>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Role label helper                                                  */
/* ------------------------------------------------------------------ */

const roleLabelMap: Record<UserRole, string> = {
  program_manager: 'Program Manager',
  reviewer: 'Reviewer',
  applicant: 'Applicant',
  compliance_officer: 'Compliance Officer',
};

/* ------------------------------------------------------------------ */
/*  Dashboard component                                                */
/* ------------------------------------------------------------------ */

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [totalCycles, setTotalCycles] = useState<number>(0);
  const [totalApplications, setTotalApplications] = useState<number>(0);
  const [draftCount, setDraftCount] = useState<number>(0);
  const [submittedCount, setSubmittedCount] = useState<number>(0);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cyclesRes, appsRes] = await Promise.all([
        listCycles(1, 1),
        listApplications(undefined, 1),
      ]);
      setTotalCycles(cyclesRes.total);
      setTotalApplications(appsRes.total);

      const drafts = appsRes.items.filter((a) => a.status === 'draft').length;
      const submitted = appsRes.items.filter((a) => a.status === 'submitted').length;
      setDraftCount(drafts);
      setSubmittedCount(submitted);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load dashboard data.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const role: UserRole = user?.role ?? 'applicant';
  const kpiCards = buildKpiCards(role, totalCycles, totalApplications, draftCount, submittedCount);
  const activityItems = recentActivityByRole[role];

  /* ---- Loading skeleton ---- */
  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <div className="h-8 w-48 animate-pulse bg-neutral-200 rounded mb-1" />
          <div className="h-5 w-64 animate-pulse bg-neutral-200 rounded" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="bg-white rounded-xl shadow-card p-6">
          <div className="h-6 w-40 animate-pulse bg-neutral-200 rounded mb-4" />
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonActivity key={i} />
          ))}
        </div>
      </div>
    );
  }

  /* ---- Error state ---- */
  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-neutral-900">Dashboard</h1>
        <Alert variant="error" title="Error loading dashboard">
          <p>{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            className="mt-3"
          >
            Retry
          </Button>
        </Alert>
      </div>
    );
  }

  /* ---- Main dashboard ---- */
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">
          Welcome back{user?.full_name ? `, ${user.full_name}` : ''}
        </h1>
        <p className="text-neutral-500 mt-1">
          {roleLabelMap[role]} Dashboard &mdash; here&apos;s your overview.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiCards.map((kpi) => (
          <Card key={kpi.title} className="hover:shadow-card-hover transition-shadow">
            <div className="flex items-center gap-4">
              <div
                className={`flex items-center justify-center h-12 w-12 rounded-lg ${kpi.iconBg} ${kpi.iconColor}`}
              >
                {kpi.icon}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-neutral-500 truncate">
                  {kpi.title}
                </p>
                <p className="text-2xl font-bold text-neutral-900">{kpi.value}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1 text-sm">
              {kpi.trend.direction === 'up' ? (
                <span className="flex items-center gap-0.5 text-success">
                  <TrendUpIcon />
                  {kpi.trend.percentage}%
                </span>
              ) : (
                <span className="flex items-center gap-0.5 text-error">
                  <TrendDownIcon />
                  {kpi.trend.percentage}%
                </span>
              )}
              <span className="text-neutral-400 ml-1">vs last period</span>
            </div>
          </Card>
        ))}
      </div>

      {/* Middle row: Gauge + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gauge chart */}
        <Card className="lg:col-span-1 flex flex-col items-center justify-center py-8">
          <Gauge
            value={role === 'reviewer' ? 78 : 94}
            max={100}
            label={role === 'reviewer' ? 'Avg Review Score' : 'Compliance Rate'}
          />
        </Card>

        {/* Recent Activity */}
        <Card
          className="lg:col-span-2"
          header={
            <h2 className="text-lg font-semibold text-neutral-900">
              Recent Activity
            </h2>
          }
        >
          <ul className="divide-y divide-neutral-100" aria-label="Recent activity">
            {activityItems.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary-100 text-primary-600 flex-shrink-0">
                  <ActivityIcon />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-neutral-700 truncate">
                    {item.description}
                  </p>
                  <p className="text-xs text-neutral-400">{item.timestamp}</p>
                </div>
                <StatusBadge status={item.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
