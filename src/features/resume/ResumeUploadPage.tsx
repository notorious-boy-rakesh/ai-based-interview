import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, FileText, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AnimatedProgressBar, EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { SimulationNotice } from '@/components/ui/States';
import { resumeService } from '@/services/resumeService';
import { formatBytes, formatDateTime } from '@/utils/formatters';
import { validateResumeFile } from '@/utils/validators';

export function ResumeUploadPage() {
  const { user, bumpMetrics } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Software Development Engineer');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);

  const latest = resumeService.getLatestReport();
  const versions = resumeService.getStudentVersions(user?.id);
  const adminFeedback = resumeService.getStudentFeedback(user?.id);

  const pickFile = (candidate: File | undefined) => {
    if (!candidate) return;
    setError('');
    const check = validateResumeFile(candidate);
    if (!check.valid) {
      setError(check.error || 'Invalid file.');
      setFile(null);
      return;
    }
    setFile(candidate);
  };

  const handleAnalyze = async () => {
    if (!file) {
      setError('Select a PDF or DOCX resume before starting analysis.');
      return;
    }
    setAnalyzing(true);
    setProgress(25);
    const interval = window.setInterval(() => {
      setProgress((p) => (p < 85 ? p + 15 : p));
    }, 120);

    try {
      const report = await resumeService.analyzeResume(file, targetRole);
      window.clearInterval(interval);
      setProgress(100);
      bumpMetrics();
      showToast({
        title: 'Sample Analysis Generated',
        description: `Simulated ATS report ready for ${report.fileName}.`,
        type: 'success',
      });
      navigate('/resume/report', { state: { report } });
    } catch (err) {
      window.clearInterval(interval);
      setError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <EditorialReveal>
        <SectionHeading
          eyebrow="Module 06 / Resume Diagnostics"
          title="Resume Upload & Validation"
          subtitle="Upload a PDF or DOCX resume to validate formatting constraints and inspect a simulated ATS diagnostic report."
          action={
            <Link to="/resume/report">
              <Button variant="outline" size="sm">View Latest Sample Report</Button>
            </Link>
          }
        />
      </EditorialReveal>

      <SimulationNotice
        label="Sample Analysis Service"
        message="File format (.pdf / .docx) and size (<= 5 MB) are validated locally. Generated report metrics are simulated sample outputs prior to Gemini integration."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Panel className="lg:col-span-7 space-y-5">
          <Input
            label="Target Role"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="Software Development Engineer"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              pickFile(e.dataTransfer?.files?.[0]);
            }}
            className={`rounded-md border border-dashed p-10 text-center transition-colors ${
              dragging ? 'border-acidtext dark:border-acid bg-acid/25 dark:bg-acid/5' : 'border-bordergrey bg-carbon/60 hover:border-moss'
            }`}
          >
            <UploadCloud className="h-9 w-9 text-acidtext mx-auto mb-3" />
            <p className="font-display text-base font-semibold text-chalk">
              Drop your resume document here
            </p>
            <p className="text-xs text-ash mt-1 font-mono">
              Supported formats: .PDF, .DOCX • Maximum size: 5 MB
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              aria-label="Upload resume file"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
            <Button variant="outline" size="sm" className="mt-4" onClick={() => inputRef.current?.click()}>
              Select File
            </Button>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded border border-semantic-error/50 bg-semantic-error/10 p-3 text-xs text-semantic-error">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <AnimatePresence>
            {file && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="rounded border border-bordergrey bg-elevated p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-5 w-5 text-acidtext shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-chalk truncate">{file.name}</p>
                    <p className="font-mono text-[11px] text-ash">{formatBytes(file.size)} • Validated</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => inputRef.current?.click()}
                  >
                    Replace
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<Trash2 className="h-3.5 w-3.5 text-semantic-error" />}
                    onClick={() => {
                      setFile(null);
                      setError('');
                      if (inputRef.current) inputRef.current.value = '';
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {analyzing && (
            <div className="space-y-2">
              <div className="flex justify-between font-mono text-xs text-ash">
                <span>Generating sample diagnostic report...</span>
                <span className="text-acidtext">{progress}%</span>
              </div>
              <AnimatedProgressBar percent={progress} />
            </div>
          )}

          <div className="flex justify-end">
            <Button variant="acid" size="lg" disabled={!file} loading={analyzing} onClick={handleAnalyze}>
              Initiate Sample Analysis
            </Button>
          </div>
        </Panel>

        <div className="lg:col-span-5 space-y-5">
          {latest ? (
            <Panel surface="elevated" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="copper">Latest Saved Resume</Badge>
                <Badge tone="acid">ATS {latest.overallScore}/100</Badge>
              </div>
              <p className="text-sm font-semibold text-chalk truncate">{latest.fileName}</p>
              <p className="text-xs text-ash">
                Target: {latest.targetRole} • Analyzed {formatDateTime(latest.analyzedAt)}
              </p>
              <Link to="/resume/report" className="inline-block pt-1">
                <Button variant="outline" size="sm">Open Editorial Report</Button>
              </Link>
            </Panel>
          ) : (
            <Panel surface="elevated" className="text-xs text-ash space-y-2">
              <Badge tone="neutral">Awaiting First Upload</Badge>
              <p>
                Upload a PDF or DOCX resume on the left to generate a sample ATS diagnostic and submit for administrator review.
              </p>
            </Panel>
          )}

          <Panel surface="charcoal" className="space-y-2.5 text-xs">
            <p className="font-mono text-[10px] uppercase tracking-wider text-copper">
              ATS Validation Checklist
            </p>
            {[
              'Single-column PDF or DOCX layout under size policy',
              'Action + Mechanism + Quantified Metric bullets',
              'Every upload preserves version history for Admin review',
            ].map((tip) => (
              <div key={tip} className="flex items-start gap-2 text-ash">
                <CheckCircle2 className="h-3.5 w-3.5 text-acidtext shrink-0 mt-0.5" />
                <span>{tip}</span>
              </div>
            ))}
          </Panel>

          {versions.length > 0 && (
            <Panel className="space-y-4">
              <SectionHeading
                eyebrow="Version Ledger"
                title="Resume Versions & Reviews"
              />
              <div className="space-y-2.5">
                {versions.map((rv) => (
                  <div key={rv.id} className="rounded border border-bordergrey bg-carbon p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-chalk truncate">{rv.fileName}</span>
                        <Badge tone={rv.isActive ? 'acid' : 'neutral'}>
                          v{rv.version} {rv.isActive ? '• Active' : ''}
                        </Badge>
                        <Badge tone={rv.reviewStatus === 'Revision Requested' ? 'error' : rv.reviewStatus === 'Feedback Sent' || rv.reviewStatus === 'Reviewed' ? 'success' : 'warning'}>
                          {rv.reviewStatus}
                        </Badge>
                      </div>
                      <p className="text-ash mt-1">
                        ATS {rv.report.overallScore}/100 • {formatBytes(rv.fileSize)} • {formatDateTime(rv.uploadedAt)}
                      </p>
                    </div>
                    <Link to="/resume/report" state={{ report: rv.report }}>
                      <Button variant="ghost" size="sm">Report</Button>
                    </Link>
                  </div>
                ))}
              </div>

              {adminFeedback.length > 0 && (
                <div className="pt-3 border-t border-bordergrey space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-copper">
                    Administrator Review Notes
                  </p>
                  {adminFeedback.map((fb) => (
                    <div key={fb.id} className="rounded border border-acidtext/30 bg-acid/15 dark:bg-acid/5 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-chalk">Version {fb.resumeVersion} • {fb.adminName}</span>
                        <Badge tone="success">{fb.status}</Badge>
                      </div>
                      <p className="text-ash leading-relaxed">{fb.overallFeedback}</p>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
