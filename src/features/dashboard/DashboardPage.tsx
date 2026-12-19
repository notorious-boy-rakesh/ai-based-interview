import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Bell, CheckCircle2, FileText, MessageSquare, Sparkles } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { ModuleComparisonBarChart, TrendLineChart } from '@/components/charts/CarbonCharts';
import { AnimatedCounter, AnimatedProgressBar, EditorialReveal, TiltSurface } from '@/components/motion/AnimatedPrimitives';
import { OrganicAura } from '@/components/motion/OrganicAura';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { analyticsService } from '@/services/analyticsService';
import { assessmentService } from '@/services/assessmentService';
import { communicationService } from '@/services/communicationService';
import { resumeService } from '@/services/resumeService';
import { AnalyticsSnapshot, AssessmentBlueprint, CommunicationMessage } from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

export function DashboardPage() {
  const { user, metricsVersion } = useAuth();
  const [snapshot, setSnapshot] = useState<AnalyticsSnapshot | null>(null);
  const [assigned, setAssigned] = useState<AssessmentBlueprint[]>([]);
  const [inboxAlerts, setInboxAlerts] = useState<CommunicationMessage[]>([]);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [res, inbox, asms] = await Promise.all([
        analyticsService.getSnapshot({ timeframe: 'weekly' }),
        communicationService.getStudentInbox(),
        assessmentService.getAssignedForStudent(),
      ]);
      setSnapshot(res);
      setInboxAlerts(inbox.messages.slice(0, 3));
      setUnreadAlerts(inbox.unreadCount);
      setAssigned(asms);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [metricsVersion]);

  if (loading) return <WorkspaceSkeleton />;
  if (error || !snapshot) return <ErrorState message={error} onRetry={loadData} />;

  const { summary, moduleSeries, trendSeries, recommendations, achievements, recentActivities, history } = snapshot;
  const latestResume = resumeService.getLatestReport();

  const progressRows = [
    { label: 'Aptitude Preparation', value: summary.aptitudeProgress, to: '/aptitude' },
    { label: 'Technical Foundations', value: summary.technicalProgress, to: '/technical' },
    { label: 'Coding Challenges', value: summary.codingProgress, to: '/coding' },
    { label: 'SQL Sandbox', value: summary.sqlProgress, to: '/sql' },
  ];

  return (
    <div className="space-y-8">
      {/* Editorial Asymmetric Hero Band */}
      <EditorialReveal>
        <Panel surface="charcoal" padding="p-6 sm:p-8" className="relative overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <OrganicAura variant="subtle" />
          <div className="lg:col-span-7 space-y-3 relative z-10">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge tone="acid">Candidate Workspace</Badge>
              <span className="font-mono text-[11px] uppercase tracking-widest text-ash">
                {user?.department} • Class of {user?.graduationYear}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-chalk">
              Welcome back, {user?.fullName?.split(' ')[0] || 'Candidate'}.
            </h1>
            <p className="text-sm text-ash max-w-xl">
              Target Track: <span className="text-chalk font-medium">{user?.targetRole}</span>. Move across any preparation module below — every completed session updates your readiness index.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link to="/aptitude">
                <Button variant="acid" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Start Aptitude Drill
                </Button>
              </Link>
              <Link to="/interview/setup">
                <Button variant="outline" size="sm">
                  Configure Mock Interview
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l border-bordergrey lg:pl-8 grid grid-cols-2 gap-4 relative z-10">
            <TiltSurface intensity={8} className="border border-bordergrey bg-elevated dark:bg-carbon p-4 rounded">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ash">Overall Progress</p>
              <p className="font-mono text-3xl font-bold text-acidtext mt-1">
                <AnimatedCounter value={summary.overallProgress} suffix="%" />
              </p>
              <p className="text-[11px] text-ash mt-1">Across 6 modules</p>
            </TiltSurface>
            <TiltSurface intensity={8} className="border border-bordergrey bg-elevated dark:bg-carbon p-4 rounded">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ash">Coding / SQL</p>
              <p className="font-mono text-3xl font-bold text-copper mt-1">
                <AnimatedCounter value={summary.codingSolvedCount} />/<AnimatedCounter value={summary.sqlSolvedCount} />
              </p>
              <p className="text-[11px] text-ash mt-1">Accepted solutions</p>
            </TiltSurface>
            <TiltSurface intensity={8} className="border border-bordergrey bg-elevated dark:bg-carbon p-4 rounded">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ash">Resume ATS</p>
              <p className="font-mono text-2xl font-bold text-chalk mt-1">
                <AnimatedCounter value={summary.resumeScore} suffix="/100" />
              </p>
            </TiltSurface>
            <TiltSurface intensity={8} className="border border-bordergrey bg-elevated dark:bg-carbon p-4 rounded">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ash">Mock Interviews</p>
              <p className="font-mono text-2xl font-bold text-chalk mt-1">
                <AnimatedCounter value={summary.interviewsCount} />
              </p>
            </TiltSurface>
          </div>
        </Panel>
      </EditorialReveal>

      {/* Module Progress & Resume + Mock Interview Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Panel className="lg:col-span-7 space-y-5">
          <SectionHeading
            eyebrow="Track Readiness"
            title="Core Preparation Progress"
            action={
              <Link to="/analytics" className="font-mono text-xs text-acidtext hover:underline">
                Full Analytics →
              </Link>
            }
          />
          <div className="space-y-4">
            {progressRows.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <Link to={row.to} className="font-medium text-chalk hover:text-acidtext transition-colors">
                    {row.label}
                  </Link>
                  <span className="font-mono text-xs text-acidtext font-semibold">{row.value}%</span>
                </div>
                <AnimatedProgressBar percent={row.value} tone={row.value >= 75 ? 'acid' : 'copper'} />
              </div>
            ))}
          </div>
        </Panel>

        <div className="lg:col-span-5 space-y-6">
          <Panel surface="elevated" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-copper flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" /> Resume Analysis Status
              </span>
              <Badge tone="acid">
                {latestResume ? `Sample ATS ${latestResume.overallScore}/100` : 'Pending Upload'}
              </Badge>
            </div>
            {latestResume ? (
              <>
                <p className="text-sm font-medium text-chalk truncate">{latestResume.fileName}</p>
                <p className="text-xs text-ash">
                  ATS Compatibility: {latestResume.atsCompatibility}% • {latestResume.missingKeywords.length} missing keywords flagged
                </p>
                <div className="pt-1 flex gap-2">
                  <Link to="/resume/report">
                    <Button variant="outline" size="sm">View Report</Button>
                  </Link>
                  <Link to="/resume">
                    <Button variant="ghost" size="sm">Upload New</Button>
                  </Link>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-ash">
                  Upload a PDF or DOCX resume to unlock sample ATS scoring and administrator feedback.
                </p>
                <Link to="/resume">
                  <Button variant="outline" size="sm">Upload Resume</Button>
                </Link>
              </>
            )}
          </Panel>

          <Panel surface="elevated" className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-acidtext flex items-center gap-1.5">
                <Bell className="h-3.5 w-3.5" /> Admin Feedback & Updates
              </span>
              {unreadAlerts > 0 && <Badge tone="copper">{unreadAlerts} Unread</Badge>}
            </div>
            {inboxAlerts.length === 0 ? (
              <p className="text-xs text-ash">No notifications or announcements yet.</p>
            ) : (
              <div className="space-y-1.5">
                {inboxAlerts.slice(0, 2).map((alert) => (
                  <div key={alert.id} className="rounded border border-bordergrey bg-carbon px-2.5 py-2 text-xs">
                    <p className="font-medium text-chalk truncate">{alert.title}</p>
                    <p className="text-ash truncate">{alert.message}</p>
                  </div>
                ))}
              </div>
            )}
            <Link to="/notifications" className="inline-block font-mono text-xs text-acidtext hover:underline pt-0.5">
              Open Notifications & Request Help →
            </Link>
          </Panel>

          <Panel surface="elevated" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-acidtext flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5" /> Mock Interview History
              </span>
              <Badge tone="neutral">{history.interviewReports.length} Sessions</Badge>
            </div>
            {history.interviewReports[0] ? (
              <>
                <p className="text-sm font-medium text-chalk">
                  Latest: {history.interviewReports[0].type} — {history.interviewReports[0].topic}
                </p>
                <p className="text-xs text-ash">
                  Overall Score: {history.interviewReports[0].overallScore}% • {formatDateTime(history.interviewReports[0].createdAt)}
                </p>
              </>
            ) : (
              <p className="text-xs text-ash">No sessions recorded yet.</p>
            )}
            <Link to="/interview/setup">
              <Button variant="copper" size="sm" className="mt-1">Launch Session</Button>
            </Link>
          </Panel>
        </div>
      </div>

      {/* Data-Driven Recharts Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel>
          <SectionHeading eyebrow="Trajectory" title="Weekly Readiness Trend" className="mb-4" />
          <TrendLineChart data={trendSeries} />
        </Panel>
        <Panel>
          <SectionHeading eyebrow="Benchmarks" title="Module Performance vs Target" className="mb-4" />
          <ModuleComparisonBarChart data={moduleSeries} />
        </Panel>
      </div>

      {/* Recommended Tasks, Achievements & Recent Activity */}
      {assigned.length > 0 && (
        <Panel surface="charcoal" className="space-y-3">
          <div className="flex items-center justify-between">
            <SectionHeading eyebrow="Coordinator Assignments" title="Assigned Assessments Due" />
            <Badge tone="acid">{assigned.length} Active</Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {assigned.map((asm) => (
              <div key={asm.id} className="rounded border border-bordergrey bg-carbon p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="text-sm font-semibold text-chalk">{asm.title}</p>
                  <p className="text-ash mt-0.5">
                    {asm.category} • {asm.durationMinutes} min • Due {formatDateTime(asm.deadline)}
                  </p>
                </div>
                <Link to={asm.moduleType === 'technical' ? '/technical' : `/aptitude/test?category=${encodeURIComponent(asm.category)}&limit=${asm.questionCount}`}>
                  <Button variant="acid" size="sm">Start Assigned</Button>
                </Link>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Panel className="lg:col-span-5 space-y-4">
          <SectionHeading eyebrow="Next Steps" title="Recommended Preparation" />
          <div className="space-y-3">
            {recommendations.map((rec) => (
              <div key={rec.id} className="rounded border border-bordergrey bg-carbon p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase text-copper">{rec.module}</span>
                  <Badge tone={rec.priority === 'High' ? 'error' : rec.priority === 'Medium' ? 'warning' : 'moss'}>
                    {rec.priority}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-chalk">{rec.title}</p>
                <p className="text-xs text-ash">{rec.reason}</p>
                <Link to={rec.route} className="inline-block font-mono text-xs text-acidtext hover:underline pt-1">
                  Open Module →
                </Link>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="lg:col-span-3 space-y-4">
          <SectionHeading eyebrow="Milestones" title="Achievements" />
          <div className="space-y-2.5">
            {achievements.map((a) => (
              <div
                key={a.id}
                className={`rounded border p-3 text-xs space-y-1 ${
                  a.unlocked ? 'border-acidtext/35 bg-acid/30 dark:bg-acid/5' : 'border-bordergrey bg-carbon/60 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-chalk">{a.title}</span>
                  {a.unlocked ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-acidtext" />
                  ) : (
                    <Award className="h-3.5 w-3.5 text-ash" />
                  )}
                </div>
                <p className="text-ash">{a.criteria}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="lg:col-span-4 space-y-4">
          <SectionHeading
            eyebrow="Activity Log"
            title="Recent Activity"
            action={<Sparkles className="h-4 w-4 text-acidtext" />}
          />
          <div className="divide-y divide-bordergrey">
            {recentActivities.map((act) => (
              <div key={act.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-chalk truncate">{act.title}</p>
                  <p className="text-[11px] text-ash">{act.detail}</p>
                </div>
                <div className="text-right shrink-0">
                  <Badge tone="neutral">{act.module}</Badge>
                  <p className="font-mono text-[10px] text-ash mt-1">{formatDateTime(act.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
