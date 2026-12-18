import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, FileText, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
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
    <div className="max-w-4xl space-y-6">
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

      <Panel className="space-y-5">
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

      <Panel surface="elevated" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge tone="copper">Latest Saved Sample</Badge>
          <p className="text-sm font-semibold text-chalk mt-1.5">{latest.fileName}</p>
          <p className="text-xs text-ash">
            Overall Score {latest.overallScore}/100 • Analyzed {formatDateTime(latest.analyzedAt)}
          </p>
        </div>
        <Link to="/resume/report">
          <Button variant="outline" size="sm">Open Editorial Report</Button>
        </Link>
      </Panel>
    </div>
  );
}
