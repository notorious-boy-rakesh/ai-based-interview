import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Download } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import {
  AnimatedCounter,
  AnimatedProgressBar,
  EditorialReveal,
  TiltSurface,
} from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, SimulationNotice } from '@/components/ui/States';
import { resumeService } from '@/services/resumeService';
import { ResumeReport } from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

export function ResumeReportPage() {
  const location = useLocation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const report: ResumeReport | null =
    (location.state as { report?: ResumeReport } | null)?.report || resumeService.getLatestReport();
  const adminFeedback = resumeService.getStudentFeedback(user?.id);

  if (!report) {
    return (
      <EmptyState
        title="No Resume Report Available Yet"
        description="Upload a PDF or DOCX resume to generate an editorial sample report."
        actionLabel="Upload Resume"
        onAction={() => window.location.assign('/resume')}
      />
    );
  }

  const handleDownload = () => {
    const content = [
      `AI-Based Interview Preparation System — Sample Resume Analysis Report`,
      `File: ${report.fileName}`,
      `Target Role: ${report.targetRole}`,
      `Overall Score: ${report.overallScore}/100`,
      `ATS Compatibility: ${report.atsCompatibility}%`,
      `\nStrengths:\n- ${report.strengths.join('\n- ')}`,
      `\nWeaknesses:\n- ${report.weaknesses.join('\n- ')}`,
      `\nRecommendations:\n- ${report.recommendations.join('\n- ')}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resume-report-${report.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({ title: 'Report Downloaded', description: 'Exported simulated resume summary.', type: 'success' });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/resume">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Upload Another Resume
          </Button>
        </Link>
        <div className="flex items-center gap-2">
          <Badge tone="copper">Simulated Sample Report</Badge>
          <Button variant="acid" size="sm" leftIcon={<Download className="h-4 w-4" />} onClick={handleDownload}>
            Download Report
          </Button>
        </div>
      </div>

      <SimulationNotice
        label="Simulated Sample Analysis"
        message="All scores, keyword extractions, and section reviews below are frontend sample diagnostics."
      />

      {adminFeedback.length > 0 && (
        <Panel surface="elevated" className="space-y-2 border-acidtext/40">
          <p className="font-mono text-[10px] uppercase tracking-wider text-acidtext">
            Latest Administrator Review ({adminFeedback[0].status})
          </p>
          <p className="text-xs sm:text-sm text-chalk leading-relaxed">
            {adminFeedback[0].overallFeedback}
          </p>
        </Panel>
      )}

      {/* Editorial Publication Header */}
      <EditorialReveal>
        <Panel surface="charcoal" padding="p-6 sm:p-8" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-copper">
              Diagnostic Publication
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-chalk break-words">
              {report.fileName}
            </h1>
            <p className="text-sm text-ash">
              Target Track: <span className="text-chalk">{report.targetRole}</span> • Analyzed {formatDateTime(report.analyzedAt)}
            </p>
            <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-ash">
              <div className="border-t border-bordergrey pt-2">
                <span className="font-mono uppercase text-[10px] text-copper block">Education</span>
                <span className="text-chalk">{report.educationSummary}</span>
              </div>
              <div className="border-t border-bordergrey pt-2">
                <span className="font-mono uppercase text-[10px] text-copper block">Experience</span>
                <span className="text-chalk">{report.experienceSummary}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l border-bordergrey lg:pl-8 grid grid-cols-2 gap-4">
            <TiltSurface intensity={8} className="rounded border border-bordergrey bg-carbon p-5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ash">Overall Score</p>
              <p className="font-mono text-4xl font-bold text-acidtext mt-2">
                <AnimatedCounter value={report.overallScore} />
              </p>
              <p className="font-mono text-xs text-ash mt-1">out of 100</p>
            </TiltSurface>
            <TiltSurface intensity={8} className="rounded border border-bordergrey bg-carbon p-5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ash">ATS Compatibility</p>
              <p className="font-mono text-4xl font-bold text-copper mt-2">
                <AnimatedCounter value={report.atsCompatibility} suffix="%" />
              </p>
              <p className="font-mono text-xs text-ash mt-1">Parseability</p>
            </TiltSurface>
          </div>
        </Panel>
      </EditorialReveal>

      {/* Skills & Missing Keywords Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Panel className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-wider text-acidtext">Technical Skills Detected</p>
          <div className="flex flex-wrap gap-2">
            {report.technicalSkillsDetected.map((s) => (
              <Badge key={s} tone="moss">{s}</Badge>
            ))}
          </div>
        </Panel>
        <Panel className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-wider text-chalk">Soft Skills Detected</p>
          <div className="flex flex-wrap gap-2">
            {report.softSkillsDetected.map((s) => (
              <Badge key={s} tone="neutral">{s}</Badge>
            ))}
          </div>
        </Panel>
        <Panel className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-wider text-copper">Missing Keywords</p>
          <div className="flex flex-wrap gap-2">
            {report.missingKeywords.map((k) => (
              <Badge key={k} tone="warning">+ {k}</Badge>
            ))}
          </div>
        </Panel>
      </div>

      {/* Section-Wise Diagnostics */}
      <Panel className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-chalk">Section-Wise Analysis</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {report.sections.map((sec) => (
            <div key={sec.name} className="rounded border border-bordergrey bg-carbon p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-sm text-chalk">{sec.name}</span>
                <Badge tone={sec.score >= 85 ? 'success' : sec.score >= 75 ? 'warning' : 'error'}>
                  {sec.score}/100 • {sec.status}
                </Badge>
              </div>
              <AnimatedProgressBar percent={sec.score} tone={sec.score >= 85 ? 'acid' : 'copper'} />
              <p className="text-xs text-ash">{sec.feedback}</p>
            </div>
          ))}
        </div>
      </Panel>

      {/* Strengths, Weaknesses, Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Panel className="space-y-3">
          <h3 className="font-display text-base font-semibold text-chalk">Strengths</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-ash">
            {report.strengths.map((s) => (
              <li key={s} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-semantic-success shrink-0 mt-0.5" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="space-y-3">
          <h3 className="font-display text-base font-semibold text-chalk">Weaknesses</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-ash">
            {report.weaknesses.map((w) => (
              <li key={w} className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-semantic-warning shrink-0 mt-0.5" />
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="space-y-3">
          <h3 className="font-display text-base font-semibold text-chalk">Recommendations</h3>
          <ol className="list-decimal pl-4 space-y-2 text-xs sm:text-sm text-chalk">
            {report.recommendations.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
