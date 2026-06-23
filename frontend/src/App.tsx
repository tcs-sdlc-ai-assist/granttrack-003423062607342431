import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import { Layout } from '@/components/Layout';

import Login from '@/pages/Login';
import Register from '@/pages/Register';
import Dashboard from '@/pages/Dashboard';
import GrantCycleList from '@/pages/GrantCycleList';
import GrantCycleCreate from '@/pages/GrantCycleCreate';
import GrantCycleEdit from '@/pages/GrantCycleEdit';
import GrantCycleView from '@/pages/GrantCycleView';
import ApplicationList from '@/pages/ApplicationList';
import ApplicationDraft from '@/pages/ApplicationDraft';
import ApplicationView from '@/pages/ApplicationView';
import ReviewerAssignment from '@/pages/ReviewerAssignment';
import ReviewerConflicts from '@/pages/ReviewerConflicts';
import ReviewerDashboard from '@/pages/ReviewerDashboard';
import ScoringForm from '@/pages/ScoringForm';
import ScoringResults from '@/pages/ScoringResults';
import AwardDecisions from '@/pages/AwardDecisions';
import ComplianceDashboard from '@/pages/ComplianceDashboard';
import DeliverableSubmit from '@/pages/DeliverableSubmit';
import DeliverableReview from '@/pages/DeliverableReview';
import NotificationCenter from '@/pages/NotificationCenter';
import DataExportPage from '@/pages/DataExportPage';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected routes with Layout */}
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />

              {/* Grant Cycles */}
              <Route path="/grant-cycles" element={<GrantCycleList />} />
              <Route
                path="/grant-cycles/create"
                element={
                  <ProtectedRoute allowedRoles={['program_manager']}>
                    <GrantCycleCreate />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/grant-cycles/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={['program_manager']}>
                    <GrantCycleEdit />
                  </ProtectedRoute>
                }
              />
              <Route path="/grant-cycles/:id" element={<GrantCycleView />} />

              {/* Applications */}
              <Route path="/applications" element={<ApplicationList />} />
              <Route
                path="/applications/draft"
                element={
                  <ProtectedRoute allowedRoles={['applicant']}>
                    <ApplicationDraft />
                  </ProtectedRoute>
                }
              />
              <Route path="/applications/:id" element={<ApplicationView />} />

              {/* Reviewers */}
              <Route
                path="/reviewers"
                element={
                  <ProtectedRoute allowedRoles={['program_manager']}>
                    <ReviewerAssignment />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reviewer-conflicts"
                element={
                  <ProtectedRoute allowedRoles={['reviewer']}>
                    <ReviewerConflicts />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reviewer-dashboard"
                element={
                  <ProtectedRoute allowedRoles={['reviewer']}>
                    <ReviewerDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Scoring & Awards */}
              <Route
                path="/scoring"
                element={
                  <ProtectedRoute allowedRoles={['reviewer']}>
                    <ScoringForm />
                  </ProtectedRoute>
                }
              />
              <Route path="/scoring/results" element={<ScoringResults />} />
              <Route
                path="/awards"
                element={
                  <ProtectedRoute allowedRoles={['program_manager']}>
                    <AwardDecisions />
                  </ProtectedRoute>
                }
              />

              {/* Compliance */}
              <Route path="/compliance" element={<ComplianceDashboard />} />
              <Route
                path="/compliance/submit"
                element={
                  <ProtectedRoute allowedRoles={['applicant']}>
                    <DeliverableSubmit />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/compliance/review"
                element={
                  <ProtectedRoute
                    allowedRoles={['compliance_officer', 'program_manager']}
                  >
                    <DeliverableReview />
                  </ProtectedRoute>
                }
              />

              {/* Notifications & Exports */}
              <Route path="/notifications" element={<NotificationCenter />} />
              <Route
                path="/exports"
                element={
                  <ProtectedRoute
                    allowedRoles={['program_manager', 'compliance_officer']}
                  >
                    <DataExportPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
