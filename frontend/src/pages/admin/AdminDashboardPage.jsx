import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, BrainCircuit, Code2, Database, TrendingUp, Users } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Card, CardHeader } from '@/components/common/Card';
import { DemoBanner } from '@/components/common/DemoBanner';
import { ErrorState } from '@/components/common/ErrorState';
import { DashboardSkeleton } from '@/components/common/Skeleton';
import { adminService } from '@/services/adminService';
import { formatDateTime } from '@/utils/formatters';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdmin = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getOverview();
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
  }, []);

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadAdmin} />;

  const { stats, students } = data;

  const banks = [
    { label: 'Aptitude Questions', count: stats.aptitudeCount, icon: BrainCircuit, to: '/admin/aptitude' },
    { label: 'Technical Questions', count: stats.technicalCount, icon: BookOpen, to: '/admin/technical' },
    { label: 'Coding Problems', count: stats.codingCount, icon: Code2, to: '/admin/coding' },
    { label: 'SQL Problems', count: stats.sqlCount, icon: Database, to: '/admin/sql' },
  ];

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Admin Frontend Demonstration"
        description="All student cohort insights and question bank CRUD operations modify local browser storage only."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Registered Students</p>
            <Users className="h-4 w-4 text-brand-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{stats.totalStudents}</p>
          <p className="mt-1 text-xs text-slate-500">Active demo cohort</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Avg Cohort Readiness</p>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{stats.avgReadiness}%</p>
          <p className="mt-1 text-xs text-slate-500">Across all tracked modules</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Total Question Items</p>
            <BookOpen className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.aptitudeCount + stats.technicalCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Aptitude + Technical</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Practice Workspaces</p>
            <Code2 className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.codingCount + stats.sqlCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Coding + SQL problems</p>
        </Card>
      </div>

      {/* Manage Content Banks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {banks.map((b) => {
          const Icon = b.icon;
          return (
            <Link key={b.to} to={b.to}>
              <Card hover padding="p-4" className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{b.label}</p>
                    <p className="text-xs text-slate-500">{b.count} entries</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Cohort Activity Snapshot */}
      <Card>
        <CardHeader
          title="Recent Student Activity"
          subtitle="Demo cohort readiness snapshot"
          action={
            <Link to="/admin/students" className="text-xs font-semibold text-brand-600 hover:underline">
              View All Students →
            </Link>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Student</th>
                <th className="py-2.5 pr-4 font-medium">Department</th>
                <th className="py-2.5 pr-4 font-medium">Readiness</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 font-medium">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {students.slice(0, 5).map((st) => (
                <tr key={st.id}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-slate-900 dark:text-white">{st.fullName}</p>
                    <p className="text-xs text-slate-500">{st.email}</p>
                  </td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{st.department}</td>
                  <td className="py-3 pr-4 font-semibold">{st.readinessScore}%</td>
                  <td className="py-3 pr-4">
                    <Badge tone={st.status === 'Active' ? 'success' : 'warning'}>{st.status}</Badge>
                  </td>
                  <td className="py-3 text-slate-500">{formatDateTime(st.lastActive)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
