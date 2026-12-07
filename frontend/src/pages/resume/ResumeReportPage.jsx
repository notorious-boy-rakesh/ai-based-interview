import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, FileText, Sparkles } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { DemoBanner } from '@/components/common/DemoBanner';
import { resumeService } from '@/services/resumeService';
import { formatDateTime } from '@/utils/formatters';

export function ResumeReportPage() {
  const location = useLocation();
  const report = location.state?.report || resumeService.getLatestReport();

  if (!report) {
    return (
      <Card className="text-center py-10">
        <p className="text-sm text-slate-500">No resume analysis report available yet.</p>
        <Link to="/student/resume">
          <Button variant="primary" className="mt-4">Upload Resume</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/student/resume">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Upload Another Resume
          </Button>
        </Link>
        <Badge tone="brand">
          <Sparkles className="h-3.5 w-3.5" /> Sample AI Analysis Report (Simulated)
        </Badge>
      </div>

      <DemoBanner
        title="Simulated Resume Report"
        description="This output demonstrates the structured report layout prior to Gemini API integration."
      />

      {/* Top Score Card */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-3">
            <div className="h-12 w-12 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 flex items-center justify-center shrink-0">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{report.fileName}</h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Target Role: {report.targetRole || 'SDE-1'} • Generated {formatDateTime(report.analyzedAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div>
              <p className="text-xs text-slate-500">Overall Score</p>
              <p className="text-3xl font-bold text-brand-600 dark:text-brand-400">{report.overallScore}/100</p>
            </div>
            <div className="h-10 w-px bg-slate-200 dark:bg-slate-800" />
            <div>
              <p className="text-xs text-slate-500">ATS Readability</p>
              <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{report.atsReadability}%</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Section-wise Breakdown */}
      <Card>
        <CardHeader title="Section-by-Section Diagnostics" subtitle="Contact, Education, Skills, Projects, Experience, Certifications, Formatting" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {report.sections.map((sec) => (
            <div key={sec.name} className="surface-subtle p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">{sec.name}</span>
                <Badge tone={sec.score >= 85 ? 'success' : sec.score >= 70 ? 'warning' : 'error'}>
                  {sec.score}/100 • {sec.status}
                </Badge>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className="h-full bg-brand-600" style={{ width: `${sec.score}%` }} />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{sec.feedback}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Strengths, Weaknesses, Missing Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Strengths</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {report.strengths.map((s) => (
              <li key={s} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Weaknesses</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {report.weaknesses.map((w) => (
              <li key={w} className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Missing Information</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 list-disc pl-4">
            {report.missingInformation.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Improvement Suggestions & Skills */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <CardHeader title="Suggested Improvements" subtitle="High-impact edits to increase shortlist rate" />
          <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700 dark:text-slate-200">
            {report.suggestedImprovements.map((imp) => (
              <li key={imp}>{imp}</li>
            ))}
          </ol>
        </Card>

        <Card className="space-y-4">
          <CardHeader title="Suggested Skills & Project Recommendations" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Recommended Skills to Highlight
            </p>
            <div className="flex flex-wrap gap-2">
              {report.suggestedSkills.map((sk) => (
                <Badge key={sk} tone="brand">+ {sk}</Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Project Description Tips
            </p>
            <ul className="list-disc pl-4 space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {report.projectRecommendations.map((pr) => (
                <li key={pr}>{pr}</li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}
