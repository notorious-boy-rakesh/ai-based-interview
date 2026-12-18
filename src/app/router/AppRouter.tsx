import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AdminRoute } from '@/app/router/AdminRoute';
import { ProtectedRoute } from '@/app/router/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { WorkspaceSkeleton } from '@/components/ui/States';

const LandingPage = lazy(() => import('@/features/landing/LandingPage').then((m) => ({ default: m.LandingPage })));
const RegisterPage = lazy(() => import('@/features/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const LoginPage = lazy(() => import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage })));

const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const AptitudePrepPage = lazy(() => import('@/features/aptitude/AptitudePrepPage').then((m) => ({ default: m.AptitudePrepPage })));
const AptitudeTestPage = lazy(() => import('@/features/aptitude/AptitudeTestPage').then((m) => ({ default: m.AptitudeTestPage })));
const TechnicalPrepPage = lazy(() => import('@/features/technical/TechnicalPrepPage').then((m) => ({ default: m.TechnicalPrepPage })));
const TechnicalAssessmentPage = lazy(() => import('@/features/technical/TechnicalAssessmentPage').then((m) => ({ default: m.TechnicalAssessmentPage })));
const CodingCataloguePage = lazy(() => import('@/features/coding/CodingCataloguePage').then((m) => ({ default: m.CodingCataloguePage })));
const CodingWorkspacePage = lazy(() => import('@/features/coding/CodingWorkspacePage').then((m) => ({ default: m.CodingWorkspacePage })));
const SqlWorkspacePage = lazy(() => import('@/features/sql/SqlWorkspacePage').then((m) => ({ default: m.SqlWorkspacePage })));
const ResumeUploadPage = lazy(() => import('@/features/resume/ResumeUploadPage').then((m) => ({ default: m.ResumeUploadPage })));
const ResumeReportPage = lazy(() => import('@/features/resume/ResumeReportPage').then((m) => ({ default: m.ResumeReportPage })));
const InterviewSetupPage = lazy(() => import('@/features/interview/InterviewSetupPage').then((m) => ({ default: m.InterviewSetupPage })));
const InterviewSessionPage = lazy(() => import('@/features/interview/InterviewSessionPage').then((m) => ({ default: m.InterviewSessionPage })));
const InterviewReportPage = lazy(() => import('@/features/interview/InterviewReportPage').then((m) => ({ default: m.InterviewReportPage })));
const AnalyticsPage = lazy(() => import('@/features/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const ProfileSettingsPage = lazy(() => import('@/features/profile/ProfileSettingsPage').then((m) => ({ default: m.ProfileSettingsPage })));
const AdminConsolePage = lazy(() => import('@/features/admin/AdminConsolePage').then((m) => ({ default: m.AdminConsolePage })));
const NotFoundPage = lazy(() => import('@/features/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

function RouteFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      <WorkspaceSkeleton />
    </div>
  );
}

export function AppRouter() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route element={<PublicHeader />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/aptitude" element={<AptitudePrepPage />} />
            <Route path="/aptitude/test" element={<AptitudeTestPage />} />
            <Route path="/technical" element={<TechnicalPrepPage />} />
            <Route path="/technical/assessment" element={<TechnicalAssessmentPage />} />
            <Route path="/coding" element={<CodingCataloguePage />} />
            <Route path="/coding/:problemId" element={<CodingWorkspacePage />} />
            <Route path="/sql" element={<SqlWorkspacePage />} />
            <Route path="/resume" element={<ResumeUploadPage />} />
            <Route path="/resume/report" element={<ResumeReportPage />} />
            <Route path="/interview/setup" element={<InterviewSetupPage />} />
            <Route path="/interview/session" element={<InterviewSessionPage />} />
            <Route path="/interview/report" element={<InterviewReportPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/profile" element={<ProfileSettingsPage />} />
          </Route>
        </Route>

        <Route element={<AdminRoute />}>
          <Route element={<AppShell />}>
            <Route path="/admin" element={<AdminConsolePage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
