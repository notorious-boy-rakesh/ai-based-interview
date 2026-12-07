import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { DemoBanner } from '@/components/common/DemoBanner';
import { interviewService } from '@/services/interviewService';
import { formatDateTime } from '@/utils/formatters';

export function InterviewReportPage() {
  const location = useLocation();
  const [report, setReport] = useState(location.state?.report || null);

  useEffect(() => {
    if (!report) {
      interviewService.getReports().then((list) => {
        if (list.length > 0) setReport(list[0]);
      });
    }
  }, [report]);

  if (!report) {
    return (
      <Card className="text-center py-10">
        <p className="text-sm text-slate-500">No mock interview report found yet.</p>
        <Link to="/student/interview/setup">
          <Button variant="primary" className="mt-4">Start Mock Interview</Button>
        </Link>
      </Card>
    );
  }

  const dims = report.dimensions || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/student/interview">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Interview Studio
          </Button>
        </Link>
        <Link to="/student/interview/setup">
          <Button variant="primary" size="sm" leftIcon={<RotateCcw className="h-4 w-4" />}>
            New Mock Interview
          </Button>
        </Link>
      </div>

      <DemoBanner
        title="Simulated Interview Assessment Report"
        description="Scores reflect frontend demonstration heuristics across 5 evaluation dimensions."
      />

      {/* Header Score */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge tone="violet">
              <Sparkles className="h-3.5 w-3.5" /> {report.type} • {report.difficulty}
            </Badge>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              Overall Interview Score: {report.overallScore}%
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Focus: {report.subject} • Completed {formatDateTime(report.createdAt)}
            </p>
          </div>
          <Link to="/student/analytics">
            <Button variant="outline">View Readiness Analytics</Button>
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            ['Technical Accuracy', dims.technicalAccuracy],
            ['Relevance', dims.relevance],
            ['Communication', dims.communication],
            ['Completeness', dims.completeness],
            ['Confidence (Text)', dims.confidence],
          ].map(([label, score]) => (
            <div key={label} className="surface-subtle p-3 text-center">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
              <p className="mt-1 text-xl font-bold text-brand-600 dark:text-brand-400">{score ?? 0}%</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Strengths, Weaknesses & Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Strengths</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {(report.strengths || []).map((s) => (
              <li key={s} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Areas to Improve</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {(report.weaknesses || []).map((w) => (
              <li key={w} className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Recommended Topics & Plan</h3>
          <div className="flex flex-wrap gap-1.5">
            {(report.recommendedTopics || []).map((t) => (
              <Badge key={t} tone="brand">{t}</Badge>
            ))}
          </div>
          <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-300">
            {(report.improvementPlan || ['Review missed follow-up prompts and practice structured STAR answers.']).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Question-wise Breakdown */}
      <Card>
        <CardHeader title="Question-by-Question Evaluation" subtitle="Review your answers and simulated feedback" />
        <div className="space-y-4">
          {(report.questionResults || []).map((qr, idx) => (
            <div key={idx} className="surface-subtle p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Q{idx + 1}. {qr.question}
                </p>
                <Badge tone={qr.score >= 75 ? 'success' : 'warning'}>{qr.score}%</Badge>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <span className="font-semibold">Your Answer:</span> {qr.answer}
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 p-2.5 rounded border border-slate-200 dark:border-slate-800">
                <span className="font-semibold text-brand-600 dark:text-brand-400">Feedback: </span>
                {qr.feedback}
              </p>
              {qr.followUp && (
                <p className="text-xs text-violet-700 dark:text-violet-300">
                  <span className="font-semibold">Follow-up to prepare:</span> {qr.followUp}
                </p>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
