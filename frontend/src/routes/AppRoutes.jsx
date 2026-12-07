import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardSkeleton } from '@/components/common/Skeleton';
import { AdminLayout } from '@/layouts/AdminLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { StudentLayout } from '@/layouts/StudentLayout';
import { AdminRoute } from '@/routes/AdminRoute';
import { ProtectedRoute } from '@/routes/ProtectedRoute';

// Lazy-loaded pages for optimal bundle splitting
const LandingPage = lazy(() => import('@/pages/landing/LandingPage').then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);

const StudentDashboard = lazy(() =>
  import('@/pages/dashboard/StudentDashboard').then((m) => ({ default: m.StudentDashboard }))
);
const ProfilePage = lazy(() => import('@/pages/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const AptitudeHomePage = lazy(() =>
  import('@/pages/aptitude/AptitudeHomePage').then((m) => ({ default: m.AptitudeHomePage }))
);
const AptitudeSessionPage = lazy(() =>
  import('@/pages/aptitude/AptitudeSessionPage').then((m) => ({ default: m.AptitudeSessionPage }))
);
const AptitudeResultPage = lazy(() =>
  import('@/pages/aptitude/AptitudeResultPage').then((m) => ({ default: m.AptitudeResultPage }))
);

const TechnicalHomePage = lazy(() =>
  import('@/pages/technical/TechnicalHomePage').then((m) => ({ default: m.TechnicalHomePage }))
);
const TechnicalTopicPage = lazy(() =>
  import('@/pages/technical/TechnicalTopicPage').then((m) => ({ default: m.TechnicalTopicPage }))
);

const CodingListPage = lazy(() =>
  import('@/pages/coding/CodingListPage').then((m) => ({ default: m.CodingListPage }))
);
const CodingWorkspacePage = lazy(() =>
  import('@/pages/coding/CodingWorkspacePage').then((m) => ({ default: m.CodingWorkspacePage }))
);

const SqlListPage = lazy(() => import('@/pages/sql/SqlListPage').then((m) => ({ default: m.SqlListPage })));
const SqlWorkspacePage = lazy(() =>
  import('@/pages/sql/SqlWorkspacePage').then((m) => ({ default: m.SqlWorkspacePage }))
);

const ResumeAnalyzerPage = lazy(() =>
  import('@/pages/resume/ResumeAnalyzerPage').then((m) => ({ default: m.ResumeAnalyzerPage }))
);
const ResumeReportPage = lazy(() =>
  import('@/pages/resume/ResumeReportPage').then((m) => ({ default: m.ResumeReportPage }))
);

const InterviewHomePage = lazy(() =>
  import('@/pages/interview/InterviewHomePage').then((m) => ({ default: m.InterviewHomePage }))
);
const InterviewSetupPage = lazy(() =>
  import('@/pages/interview/InterviewSetupPage').then((m) => ({ default: m.InterviewSetupPage }))
);
const InterviewSessionPage = lazy(() =>
  import('@/pages/interview/InterviewSessionPage').then((m) => ({ default: m.InterviewSessionPage }))
);
const InterviewReportPage = lazy(() =>
  import('@/pages/interview/InterviewReportPage').then((m) => ({ default: m.InterviewReportPage }))
);

const AnalyticsPage = lazy(() =>
  import('@/pages/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const RecommendationsPage = lazy(() =>
  import('@/pages/recommendations/RecommendationsPage').then((m) => ({ default: m.RecommendationsPage }))
);

const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminStudentsPage = lazy(() =>
  import('@/pages/admin/AdminStudentsPage').then((m) => ({ default: m.AdminStudentsPage }))
);
const AdminAptitudePage = lazy(() =>
  import('@/pages/admin/AdminAptitudePage').then((m) => ({ default: m.AdminAptitudePage }))
);
const AdminTechnicalPage = lazy(() =>
  import('@/pages/admin/AdminTechnicalPage').then((m) => ({ default: m.AdminTechnicalPage }))
);
const AdminCodingPage = lazy(() =>
  import('@/pages/admin/AdminCodingPage').then((m) => ({ default: m.AdminCodingPage }))
);
const AdminSqlPage = lazy(() =>
  import('@/pages/admin/AdminSqlPage').then((m) => ({ default: m.AdminSqlPage }))
);

const NotFoundPage = lazy(() => import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

function PageLoader() {
  return (
    <div className="p-6 max-w-6xl mx-auto">
      <DashboardSkeleton />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* Student Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={['student', 'admin']} />}>
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<Navigate to="/student/dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="settings" element={<SettingsPage />} />

            <Route path="aptitude" element={<AptitudeHomePage />} />
            <Route path="aptitude/practice" element={<AptitudeSessionPage mode="practice" />} />
            <Route path="aptitude/assessment" element={<AptitudeSessionPage mode="assessment" />} />
            <Route path="aptitude/result" element={<AptitudeResultPage />} />

            <Route path="technical" element={<TechnicalHomePage />} />
            <Route path="technical/:topic" element={<TechnicalTopicPage />} />

            <Route path="coding" element={<CodingListPage />} />
            <Route path="coding/:problemId" element={<CodingWorkspacePage />} />

            <Route path="sql" element={<SqlListPage />} />
            <Route path="sql/:problemId" element={<SqlWorkspacePage />} />

            <Route path="resume" element={<ResumeAnalyzerPage />} />
            <Route path="resume/report" element={<ResumeReportPage />} />

            <Route path="interview" element={<InterviewHomePage />} />
            <Route path="interview/setup" element={<InterviewSetupPage />} />
            <Route path="interview/session" element={<InterviewSessionPage />} />
            <Route path="interview/report" element={<InterviewReportPage />} />

            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="recommendations" element={<RecommendationsPage />} />
          </Route>
        </Route>

        {/* Admin Protected Routes */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="students" element={<AdminStudentsPage />} />
            <Route path="aptitude" element={<AdminAptitudePage />} />
            <Route path="technical" element={<AdminTechnicalPage />} />
            <Route path="coding" element={<AdminCodingPage />} />
            <Route path="sql" element={<AdminSqlPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
