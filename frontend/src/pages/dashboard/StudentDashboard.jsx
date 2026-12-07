import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Code2,
  Database,
  FileSearch,
  MessageSquareCode,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { ErrorState } from '@/components/common/ErrorState';
import { DashboardSkeleton } from '@/components/common/Skeleton';
import { ModuleBarChart } from '@/components/charts/ModuleBarChart';
import { ProgressLineChart } from '@/components/charts/ProgressLineChart';
import { useAuth } from '@/context/AuthContext';
import { analyticsService } from '@/services/analyticsService';
import { useAppStore } from '@/store/useAppStore';
import { formatDateTime } from '@/utils/formatters';

const QUICK_MODULES = [
  { title: 'Aptitude Prep', desc: 'Quant, Logic & Verbal drills', icon: BrainCircuit, to: '/student/aptitude' },
  { title: 'Technical Prep', desc: '9 CS core interview topics', icon: BookOpen, to: '/student/technical' },
  { title: 'Coding Practice', desc: 'Monaco multi-language IDE', icon: Code2, to: '/student/coding' },
  { title: 'SQL Sandbox', desc: 'Schemas & query challenges', icon: Database, to: '/student/sql' },
  { title: 'Resume Analyzer', desc: 'ATS readability & tips', icon: FileSearch, to: '/student/resume' },
  { title: 'Mock Interview', desc: 'Simulated Q&A evaluation', icon: MessageSquareCode, to: '/student/interview' },
];

export function StudentDashboard() {
  const { user } = useAuth();
  const metricsVersion = useAppStore((s) => s.metricsVersion);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsService.getStudentDashboardAndAnalytics({ timeframe: 'weekly' });
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [metricsVersion]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const { summary, moduleScores, strengths, weaknesses, recommendations, recentActivity, progressSeries } = data;
  const profileFieldsFilled = [
    user?.fullName,
    user?.collegeName,
    user?.department,
    user?.graduationYear,
    user?.skills?.length > 0,
    user?.targetRole,
  ].filter(Boolean).length;
  const profileCompletion = Math.round((profileFieldsFilled / 6) * 100);

  return (
    <div className="space-y-6">
      {/* Welcome & Profile Summary Banner */}
      <Card className="bg-gradient-to-r from-brand-600 to-violet-600 text-white border-0 shadow-elevated">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
              <Sparkles className="h-3.5 w-3.5" /> Interview Readiness Workspace
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome back, {user?.fullName?.split(' ')[0] || 'Candidate'}
            </h2>
            <p className="text-sm text-brand-100 max-w-2xl">
              {user?.collegeName} • {user?.department} (Class of {user?.graduationYear}) • Target:{' '}
              <span className="font-semibold text-white">{user?.targetRole || 'SDE-1'}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 bg-white/10 rounded-xl p-4 backdrop-blur-sm">
            <div>
              <p className="text-xs text-brand-100">Interview Readiness</p>
              <p className="text-3xl font-bold text-white">{summary.readinessScore}%</p>
            </div>
            <div className="h-10 w-px bg-white/20 hidden sm:block" />
            <div>
              <p className="text-xs text-brand-100">Overall Prep Score</p>
              <p className="text-3xl font-bold text-white">{summary.overallScore}%</p>
            </div>
            <div className="h-10 w-px bg-white/20 hidden sm:block" />
            <div>
              <p className="text-xs text-brand-100">Profile Complete</p>
              <Link to="/student/profile" className="text-sm font-semibold text-white underline">
                {profileCompletion}% Edit
              </Link>
            </div>
          </div>
        </div>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Practice Questions</p>
            <BrainCircuit className="h-4 w-4 text-brand-600 dark:text-brand-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{summary.totalPracticeQuestions}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Aptitude + Technical drills</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Coding Solved</p>
            <Code2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{summary.codingSolved} / 6</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Simulated accepted solutions</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">SQL Problems Solved</p>
            <Database className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{summary.sqlSolved} / 6</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Queries verified in sandbox</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Mock Interviews</p>
            <Award className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.mockInterviewsCompleted}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Resume ATS: {summary.resumeScore}/100</p>
        </Card>
      </div>

      {/* All 6 Preparation Modules (Unrestricted Access) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Preparation Modules
          </h3>
          <Link to="/student/analytics" className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline">
            View Full Analytics →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <Link key={m.to} to={m.to}>
                <Card hover padding="p-4" className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{m.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{m.desc}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Weekly Progress Trajectory"
            subtitle="Readiness growth across core modules"
            action={<Badge tone="brand"><TrendingUp className="h-3 w-3" /> Live Demo</Badge>}
          />
          <ProgressLineChart data={progressSeries} />
        </Card>

        <Card>
          <CardHeader
            title="Module Performance vs Target"
            subtitle="Current score compared to 85% placement target"
          />
          <ModuleBarChart data={moduleScores} />
        </Card>
      </div>

      {/* Strengths, Weaknesses, Recommendations & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="space-y-4">
          <CardHeader title="Strengths & Focus Areas" subtitle="Derived from your current results" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2">
              Strengths
            </p>
            <div className="space-y-2.5">
              {strengths.map((s) => (
                <div key={s.title} className="flex items-start gap-2.5 text-xs sm:text-sm">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{s.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{s.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-2">
              Areas to Improve
            </p>
            <div className="space-y-2.5">
              {weaknesses.map((w) => (
                <div key={w.title} className="flex items-start gap-2.5 text-xs sm:text-sm">
                  <Target className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{w.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{w.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recommended Next Steps"
            subtitle="Personalized action queue"
            action={
              <Link to="/student/recommendations" className="text-xs font-medium text-brand-600 hover:underline">
                View All
              </Link>
            }
          />
          <div className="space-y-3">
            {recommendations.slice(0, 3).map((rec) => (
              <div key={rec.id} className="surface-subtle p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">{rec.module}</span>
                  <Badge tone={rec.priority === 'High' ? 'error' : rec.priority === 'Medium' ? 'warning' : 'info'}>
                    {rec.priority}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{rec.suggestedActivity}</p>
                <Link to={rec.route}>
                  <Button variant="ghost" size="sm" className="px-0 h-7 text-brand-600 dark:text-brand-400">
                    Start Activity →
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent Activity" subtitle="Latest logged submissions" />
          <div className="space-y-3">
            {recentActivity.slice(0, 5).map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-3 pb-2.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{act.title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{act.meta}</p>
                </div>
                <div className="text-right shrink-0">
                  <Badge tone="neutral">{act.module}</Badge>
                  <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(act.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
