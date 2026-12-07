import { useCallback, useEffect, useState } from 'react';
import { Award, BarChart3, CheckCircle2, FileDown } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { ErrorState } from '@/components/common/ErrorState';
import { Select } from '@/components/common/Select';
import { DashboardSkeleton } from '@/components/common/Skeleton';
import { CompletionPieChart } from '@/components/charts/CompletionPieChart';
import { ModuleBarChart } from '@/components/charts/ModuleBarChart';
import { ProgressLineChart } from '@/components/charts/ProgressLineChart';
import { SkillRadarChart } from '@/components/charts/SkillRadarChart';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { analyticsService } from '@/services/analyticsService';
import { useAppStore } from '@/store/useAppStore';
import { formatDateTime } from '@/utils/formatters';

export function AnalyticsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const metricsVersion = useAppStore((s) => s.metricsVersion);

  const [timeframe, setTimeframe] = useState('weekly');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsService.getStudentDashboardAndAnalytics({ timeframe, moduleFilter });
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [timeframe, moduleFilter]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics, metricsVersion]);

  const handlePrintReadinessReport = () => {
    showToast({
      title: 'Readiness Summary Prepared',
      description: 'Opening browser print / PDF export dialog for your Interview Readiness Report.',
      type: 'info',
    });
    if (typeof window !== 'undefined' && window.print) {
      window.print();
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadAnalytics} />;

  const { summary, moduleScores, allModuleScores, progressSeries, radarData, completionDistribution, history } = data;

  return (
    <div className="space-y-6">
      {/* Filter Bar & Readiness Report Action */}
      <Card padding="p-4" className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-lg">
          <Select
            label="Timeframe"
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            options={[
              { value: 'weekly', label: 'Weekly Progress (7 Days)' },
              { value: 'monthly', label: 'Monthly Progress (4 Weeks)' },
            ]}
          />
          <Select
            label="Module Filter"
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Preparation Modules' },
              { value: 'aptitude', label: 'Aptitude' },
              { value: 'technical', label: 'Technical Prep' },
              { value: 'coding', label: 'Coding' },
              { value: 'sql', label: 'SQL' },
              { value: 'resume', label: 'Resume' },
              { value: 'interview', label: 'Mock Interview' },
            ]}
          />
        </div>

        <Button
          variant="outline"
          leftIcon={<FileDown className="h-4 w-4" />}
          onClick={handlePrintReadinessReport}
        >
          Export Readiness Report
        </Button>
      </Card>

      {/* Final Interview Readiness Summary */}
      <Card>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <Badge tone={summary.readinessScore >= 75 ? 'success' : 'brand'}>
              <Award className="h-3.5 w-3.5" /> Final Interview Readiness Report
            </Badge>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {user?.fullName} — {summary.readinessScore}% Ready
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Target Role: {user?.targetRole || 'Software Development Engineer'} • Overall Preparation Score: {summary.overallScore}%
            </p>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {allModuleScores.map((m) => (
              <div key={m.key} className="surface-subtle px-3 py-2 text-center">
                <p className="text-[11px] text-slate-500 truncate">{m.module}</p>
                <p className="text-base font-bold text-slate-900 dark:text-white">{m.score}%</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* 4 Recharts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Progress Over Time"
            subtitle={timeframe === 'monthly' ? '4-week trajectory' : '7-day trajectory'}
          />
          <ProgressLineChart data={progressSeries} />
        </Card>

        <Card>
          <CardHeader title="Module Comparison" subtitle="Current accuracy vs 85% benchmark" />
          <ModuleBarChart data={moduleScores} />
        </Card>

        <Card>
          <CardHeader title="Skill Analysis Radar" subtitle="Balanced readiness across 6 core competencies" />
          <SkillRadarChart data={radarData} />
        </Card>

        <Card>
          <CardHeader title="Activity Completion Distribution" subtitle="Total logged attempts per module" />
          <CompletionPieChart data={completionDistribution} />
        </Card>
      </div>

      {/* Assessment History */}
      <Card>
        <CardHeader
          title="Assessment & Submission History"
          subtitle="Unified log across Aptitude, Coding, SQL, and Mock Interviews"
          action={<BarChart3 className="h-4 w-4 text-slate-400" />}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Aptitude Assessments</h4>
            {history.aptitudeAttempts.slice(0, 4).map((a) => (
              <div key={a.id} className="surface-subtle p-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{a.category}</p>
                  <p className="text-slate-500">{formatDateTime(a.submittedAt)}</p>
                </div>
                <Badge tone={a.score >= 70 ? 'success' : 'warning'}>{a.score}%</Badge>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Mock Interviews & Submissions</h4>
            {history.interviewReports.slice(0, 2).map((r) => (
              <div key={r.id} className="surface-subtle p-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{r.type}: {r.subject}</p>
                  <p className="text-slate-500">{formatDateTime(r.createdAt)}</p>
                </div>
                <Badge tone="violet">{r.overallScore}%</Badge>
              </div>
            ))}
            {history.codingSubmissions.slice(0, 2).map((c) => (
              <div key={c.id} className="surface-subtle p-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{c.problemTitle}</p>
                    <p className="text-slate-500">{c.language}</p>
                  </div>
                </div>
                <Badge tone={c.status === 'Accepted' ? 'success' : 'error'}>{c.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
