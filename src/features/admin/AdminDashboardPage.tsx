import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BellRing, CheckCircle2, Clock, FileText, Users } from 'lucide-react';
import { ModuleComparisonBarChart, TrendLineChart } from '@/components/charts/CarbonCharts';
import { AnimatedCounter, EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge, BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { EmptyState, ErrorState, SimulationNotice, WorkspaceSkeleton } from '@/components/ui/States';
import { AdminOverviewData, adminService } from '@/services/adminService';
import { formatDateTime } from '@/utils/formatters';

function classificationTone(cls: string): BadgeTone {
  switch (cls) {
    case 'Attention Required':
    case 'Action Required':
      return 'error';
    case 'Review Required':
      return 'warning';
    case 'Feedback Available':
    case 'Completed':
      return 'success';
    default:
      return 'neutral';
  }
}

export function AdminDashboardPage() {
  const [dateRange, setDateRange] = useState<'7d' | '30d' | 'all'>('all');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await adminService.getOverview(dateRange));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error || !data) return <ErrorState message={error} onRetry={load} />;

  const { kpis, students, recentActivities, pendingActions, engagementTrends, moduleAverages } = data;

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Admin Overview / Administration & Content Console"
          title="Platform Operations Overview"
          subtitle="Real-time local overview derived from student assessments, resume submissions, coding drills, and communication queues."
        />
        <div className="w-44">
          <Select
            label="Time Window"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as '7d' | '30d' | 'all')}
            options={[
              { value: 'all', label: 'All Time' },
              { value: '30d', label: 'Last 30 Days' },
              { value: '7d', label: 'Last 7 Days' },
            ]}
          />
        </div>
      </EditorialReveal>

      <SimulationNotice
        label="Frontend Control Center"
        message="All cohort telemetry, approvals, question publishing, and notifications synchronize across Student & Admin portals via local storage."
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Total Students</p>
          <p className="font-mono text-2xl font-bold text-acidtext mt-1">
            <AnimatedCounter value={kpis.totalStudents} />
          </p>
          <p className="text-[11px] text-ash mt-1">
            {kpis.activeStudents} Active • {kpis.inactiveOrAttentionStudents} Flagged/Inactive
          </p>
        </Panel>
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">New Registrations</p>
          <p className="font-mono text-2xl font-bold text-chalk mt-1">
            <AnimatedCounter value={kpis.newRegistrationsCount} />
          </p>
          <p className="text-[11px] text-ash mt-1">Recent 14-day cohort joiners</p>
        </Panel>
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Completed Assessments</p>
          <p className="font-mono text-2xl font-bold text-copper mt-1">
            <AnimatedCounter value={kpis.completedAssessments} />
          </p>
          <p className="text-[11px] text-ash mt-1">Avg Score: {kpis.averageAssessmentScore}%</p>
        </Panel>
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Pending Reviews</p>
          <p className="font-mono text-2xl font-bold text-semantic-warning mt-1">
            <AnimatedCounter value={kpis.pendingReviewCount} />
          </p>
          <p className="text-[11px] text-ash mt-1">
            {kpis.newlySubmittedOrUpdatedResumes} resumes awaiting review
          </p>
        </Panel>
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Resumes & Interviews</p>
          <p className="font-mono text-2xl font-bold text-chalk mt-1">
            <AnimatedCounter value={kpis.totalResumes} /> / <AnimatedCounter value={kpis.interviewParticipation} />
          </p>
          <p className="text-[11px] text-ash mt-1">Resume versions / Interview sessions</p>
        </Panel>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel>
          <SectionHeading eyebrow="Engagement Trends" title="Cohort Readiness Trajectory" className="mb-4" />
          <TrendLineChart data={engagementTrends} />
        </Panel>
        <Panel>
          <SectionHeading eyebrow="Performance" title="Module Averages vs Benchmark" className="mb-4" />
          <ModuleComparisonBarChart data={moduleAverages} />
        </Panel>
      </div>

      {/* Pending Admin Actions & Recent Platform Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Panel className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <SectionHeading eyebrow="Triage Queue" title="Pending Administrative Actions" />
            <Link to="/admin/activities" className="font-mono text-xs text-acidtext hover:underline">
              Open Feed →
            </Link>
          </div>
          {pendingActions.length === 0 ? (
            <EmptyState
              title="All Caught Up"
              description="No unreviewed resumes, flagged scores, or open student requests in this window."
            />
          ) : (
            <div className="space-y-2.5">
              {pendingActions.slice(0, 6).map((act) => (
                <div key={act.id} className="rounded border border-bordergrey bg-carbon p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={classificationTone(act.classification)}>{act.classification}</Badge>
                      <span className="font-mono text-[10px] text-ash">{act.module}</span>
                    </div>
                    <p className="text-sm font-medium text-chalk truncate">{act.studentName}</p>
                    <p className="text-xs text-ash">{act.description}</p>
                  </div>
                  <Link
                    to={
                      act.resourceType === 'resume'
                        ? '/admin/resumes'
                        : act.resourceType === 'support'
                        ? '/admin/communication'
                        : `/admin/students/${act.studentId}`
                    }
                  >
                    <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                      Handle
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <SectionHeading eyebrow="Live Ledger" title="Recent Student Activities" />
            <Link to="/admin/students" className="font-mono text-xs text-copper hover:underline">
              All Students →
            </Link>
          </div>
          {recentActivities.length === 0 ? (
            <EmptyState title="No recent activities recorded" />
          ) : (
            <div className="space-y-2">
              {recentActivities.slice(0, 6).map((act) => (
                <div key={act.id} className="rounded border border-bordergrey bg-carbon px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-chalk truncate">
                      <span className="text-acidtext">{act.studentName}</span> — {act.description}
                    </p>
                    <p className="font-mono text-[10px] text-ash mt-0.5 flex items-center gap-1.5">
                      <Clock className="h-3 w-3" /> {formatDateTime(act.createdAt)} • {act.module}
                    </p>
                  </div>
                  <Badge tone={classificationTone(act.classification)}>{act.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Cohort Snapshot Directory Preview */}
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading
            eyebrow="Student Directory Snapshot"
            title="Registered Candidates"
          />
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/questions">
              <Button variant="outline" size="sm" leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                Question Bank
              </Button>
            </Link>
            <Link to="/admin/resumes">
              <Button variant="outline" size="sm" leftIcon={<FileText className="h-3.5 w-3.5" />}>
                Resume Reviews
              </Button>
            </Link>
            <Link to="/admin/communication">
              <Button variant="outline" size="sm" leftIcon={<BellRing className="h-3.5 w-3.5" />}>
                Announcements
              </Button>
            </Link>
            <Link to="/admin/students">
              <Button variant="acid" size="sm" leftIcon={<Users className="h-3.5 w-3.5" />}>
                Manage All Students
              </Button>
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-bordergrey font-mono text-[11px] uppercase text-ash">
                <th className="py-2.5 pr-4">Candidate</th>
                <th className="py-2.5 pr-4">Department</th>
                <th className="py-2.5 pr-4">Progress</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bordergrey">
              {students.slice(0, 6).map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 pr-4">
                    <p className="font-medium text-chalk">{s.fullName}</p>
                    <p className="font-mono text-[11px] text-ash">{s.email}</p>
                  </td>
                  <td className="py-2.5 pr-4 text-ash">{s.department}</td>
                  <td className="py-2.5 pr-4 font-mono text-acidtext font-semibold">{s.overallProgress}%</td>
                  <td className="py-2.5 pr-4">
                    <Badge tone={s.status === 'Active' ? 'success' : s.status === 'Inactive' ? 'neutral' : 'warning'}>
                      {s.status}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-right">
                    <Link to={`/admin/students/${s.id}`}>
                      <Button variant="ghost" size="sm">Inspect →</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
