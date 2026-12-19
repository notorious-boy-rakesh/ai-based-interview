import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import { AnimatedCounter, EditorialReveal, TiltSurface } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { SimulationNotice, WorkspaceSkeleton } from '@/components/ui/States';
import { interviewService } from '@/services/interviewService';
import { InterviewReport } from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

export function InterviewReportPage() {
  const location = useLocation();
  const [report, setReport] = useState<InterviewReport | null>(
    (location.state as { report?: InterviewReport } | null)?.report || null
  );
  const [loading, setLoading] = useState(!report);

  useEffect(() => {
    if (!report) {
      interviewService
        .getReports()
        .then((list) => {
          if (list[0]) setReport(list[0]);
        })
        .finally(() => setLoading(false));
    }
  }, [report]);

  if (loading) return <WorkspaceSkeleton />;
  if (!report) {
    return (
      <Panel className="text-center py-12">
        <p className="text-sm text-ash">No interview reports generated yet.</p>
        <Link to="/interview/setup">
          <Button variant="acid" className="mt-4">Start Mock Interview</Button>
        </Link>
      </Panel>
    );
  }

  const d = report.dimensions;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge tone="copper">{report.type} • {report.difficulty}</Badge>
        <Link to="/interview/setup">
          <Button variant="acid" size="sm" leftIcon={<RotateCcw className="h-4 w-4" />}>
            Retake Interview
          </Button>
        </Link>
      </div>

      <SimulationNotice
        label="Simulated Feedback Report"
        message="Scores are computed using deterministic frontend scoring rules."
      />

      <EditorialReveal>
        <Panel surface="charcoal" padding="p-6 sm:p-8" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-copper">
              Assessment Summary
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-chalk">
              Overall Score: <span className="text-acidtext"><AnimatedCounter value={report.overallScore} suffix="%" /></span>
            </h1>
            <p className="text-xs sm:text-sm text-ash">
              Topic: {report.topic} • {formatDateTime(report.createdAt)}
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['Communication', d.communication],
              ['Technical', d.technicalKnowledge],
              ['Confidence', d.confidence],
              ['Relevance', d.relevance],
            ].map(([lbl, val]) => (
              <TiltSurface key={String(lbl)} intensity={7} className="rounded border border-bordergrey bg-carbon p-4 text-center">
                <p className="font-mono text-[10px] uppercase text-ash">{lbl}</p>
                <p className="font-mono text-2xl font-bold text-acidtext mt-1">
                  <AnimatedCounter value={Number(val)} suffix="%" />
                </p>
              </TiltSurface>
            ))}
          </div>
        </Panel>
      </EditorialReveal>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Panel className="space-y-3">
          <h2 className="font-display text-base font-semibold text-chalk">Strengths</h2>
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
          <h2 className="font-display text-base font-semibold text-chalk">Areas for Improvement</h2>
          <ul className="space-y-2 text-xs sm:text-sm text-ash">
            {report.improvements.map((i) => (
              <li key={i} className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-semantic-warning shrink-0 mt-0.5" />
                <span>{i}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel className="space-y-3">
          <h2 className="font-display text-base font-semibold text-chalk">Suggested Improvements</h2>
          <ol className="list-decimal pl-4 space-y-2 text-xs sm:text-sm text-chalk">
            {report.suggestedActions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ol>
        </Panel>
      </div>

      {report.adminSupplementaryFeedback && (
        <Panel surface="elevated" className="space-y-1.5 border-acidtext/40">
          <p className="font-mono text-[10px] uppercase tracking-wider text-acidtext">
            Admin Supplementary Feedback {report.evaluatedByAdmin ? `• ${report.evaluatedByAdmin}` : ''}
          </p>
          <p className="text-xs sm:text-sm text-chalk leading-relaxed">
            {report.adminSupplementaryFeedback}
          </p>
        </Panel>
      )}

      <Panel className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-chalk">Question-Wise Feedback</h2>
        {report.questionFeedback.map((qf, idx) => (
          <div key={idx} className="rounded border border-bordergrey bg-carbon p-4 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-chalk">Q{idx + 1}. {qf.question}</p>
              <Badge tone={qf.score >= 75 ? 'success' : 'warning'}>{qf.score}%</Badge>
            </div>
            <p className="text-xs text-ash"><strong className="text-chalk">Response:</strong> {qf.answer}</p>
            <p className="text-xs text-copper border-l-2 border-copper pl-3">{qf.feedback}</p>
          </div>
        ))}
      </Panel>
    </div>
  );
}
