import { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, FileDown } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import {
  ActivityPieChart,
  CompetencyRadarChart,
  ModuleComparisonBarChart,
  TrendLineChart,
} from '@/components/charts/CarbonCharts';
import {
  AnimatedCounter,
  EditorialReveal,
  StaggerGroup,
  StaggerItem,
  TiltSurface,
} from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { EmptyState, ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { analyticsService } from '@/services/analyticsService';
import { AnalyticsSnapshot } from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

export function AnalyticsPage() {
  const { user, metricsVersion } = useAuth();
  const { showToast } = useToast();

  const [timeframe, setTimeframe] = useState<'weekly' | 'monthly'>('weekly');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [snapshot, setSnapshot] = useState<AnalyticsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setSnapshot(await analyticsService.getSnapshot({ timeframe, moduleFilter }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [timeframe, moduleFilter]);

  useEffect(() => {
    load();
  }, [load, metricsVersion]);

  if (loading) return <WorkspaceSkeleton />;
  if (error || !snapshot) return <ErrorState message={error} onRetry={load} />;

  const { summary, moduleSeries, trendSeries, skillDistribution, achievements, recentActivities, history } = snapshot;

  const pieData = [
    { name: 'Aptitude', value: history.aptitudeAttempts.length },
    { name: 'Coding', value: history.codingSubmissions.length },
    { name: 'SQL', value: history.sqlSubmissions.length },
    { name: 'Interviews', value: history.interviewReports.length },
  ];

  return (
    <div className="space-y-8">
      <EditorialReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Module 08 / Performance Analytics"
          title="Performance & Readiness Analytics"
          subtitle="Track longitudinal trends, competency balance, achievements, and submission history."
        />
        <Button
          variant="outline"
          size="sm"
          leftIcon={<FileDown className="h-4 w-4" />}
          onClick={() => {
            showToast({ title: 'Opening Print / Export View', type: 'info' });
            window.print?.();
          }}
        >
          Export Summary
        </Button>
      </EditorialReveal>

      <Panel padding="p-4" className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
        <Select
          label="Timeframe Filter"
          value={timeframe}
          onChange={(e) => setTimeframe(e.target.value as 'weekly' | 'monthly')}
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
            { value: 'all', label: 'All Modules' },
            { value: 'aptitude', label: 'Aptitude' },
            { value: 'technical', label: 'Technical' },
            { value: 'coding', label: 'Coding' },
            { value: 'sql', label: 'SQL' },
            { value: 'resume', label: 'Resume' },
            { value: 'interview', label: 'Mock Interview' },
          ]}
        />
      </Panel>

      {/* Overall Summary Strip */}
      <Panel surface="elevated" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {([
          ['Overall', summary.overallProgress, 'text-acidtext'],
          ['Aptitude', summary.aptitudeProgress, 'text-chalk'],
          ['Technical', summary.technicalProgress, 'text-chalk'],
          ['Coding', summary.codingProgress, 'text-copper'],
          ['SQL', summary.sqlProgress, 'text-chalk'],
          ['Interview', summary.interviewScore, 'text-acidtext'],
        ] as const).map(([label, val, color]) => (
          <div key={label} className="border-r last:border-r-0 border-bordergrey pr-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ash">{label}</p>
            <p className={`font-mono text-2xl font-bold mt-1 ${color}`}>
              <AnimatedCounter value={val} suffix="%" />
            </p>
          </div>
        ))}
      </Panel>

      {/* 4 Recharts Visualizations */}
      <StaggerGroup className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StaggerItem>
          <TiltSurface intensity={3}>
            <Panel>
              <SectionHeading eyebrow="Historical Trends" title="Progress Over Time" className="mb-4" />
              <TrendLineChart data={trendSeries} />
            </Panel>
          </TiltSurface>
        </StaggerItem>
        <StaggerItem>
          <TiltSurface intensity={3}>
            <Panel>
              <SectionHeading eyebrow="Module Progress" title="Current vs Benchmark (85%)" className="mb-4" />
              <ModuleComparisonBarChart data={moduleSeries} />
            </Panel>
          </TiltSurface>
        </StaggerItem>
        <StaggerItem>
          <TiltSurface intensity={3}>
            <Panel>
              <SectionHeading eyebrow="Competency Shape" title="Skill Distribution Radar" className="mb-4" />
              <CompetencyRadarChart data={skillDistribution} />
            </Panel>
          </TiltSurface>
        </StaggerItem>
        <StaggerItem>
          <TiltSurface intensity={3}>
            <Panel>
              <SectionHeading eyebrow="Activity Volume" title="Completed Sessions Share" className="mb-4" />
              <ActivityPieChart data={pieData} />
            </Panel>
          </TiltSurface>
        </StaggerItem>
      </StaggerGroup>

      {/* Achievements & Activity History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Panel className="lg:col-span-5 space-y-4">
          <SectionHeading eyebrow="Milestones" title={`Achievements (${user?.fullName})`} />
          <div className="space-y-2.5">
            {achievements.map((a) => (
              <div
                key={a.id}
                className={`rounded border p-3 flex items-center justify-between gap-3 text-xs ${
                  a.unlocked ? 'border-acidtext/45 dark:border-acid/45 bg-acid/25 dark:bg-acid/5' : 'border-bordergrey bg-carbon opacity-65'
                }`}
              >
                <div>
                  <p className="font-semibold text-chalk">{a.title}</p>
                  <p className="text-ash">{a.criteria}</p>
                </div>
                {a.unlocked ? (
                  <CheckCircle2 className="h-4 w-4 text-acidtext shrink-0" />
                ) : (
                  <Award className="h-4 w-4 text-ash shrink-0" />
                )}
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="lg:col-span-7 space-y-4">
          <SectionHeading eyebrow="History" title="Recent Assessment & Practice Log" />
          {recentActivities.length === 0 ? (
            <EmptyState title="No activity logged yet" />
          ) : (
            <div className="divide-y divide-bordergrey">
              {recentActivities.map((act) => (
                <div key={act.id} className="py-3 flex items-center justify-between gap-4 text-xs sm:text-sm">
                  <div>
                    <p className="font-medium text-chalk">{act.title}</p>
                    <p className="text-xs text-ash">{act.detail}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge tone="neutral">{act.module}</Badge>
                    <p className="font-mono text-[10px] text-ash mt-1">{formatDateTime(act.timestamp)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
