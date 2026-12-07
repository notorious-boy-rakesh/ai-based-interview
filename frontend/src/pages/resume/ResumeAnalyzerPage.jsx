import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, FileSearch, FileText, Trash2, UploadCloud } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { DemoBanner } from '@/components/common/DemoBanner';
import { Input } from '@/components/common/Input';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { resumeService } from '@/services/resumeService';
import { useAppStore } from '@/store/useAppStore';
import { formatBytes, formatDateTime } from '@/utils/formatters';
import { validateResumeFile } from '@/utils/validators';

export function ResumeAnalyzerPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const bumpMetrics = useAppStore((s) => s.bumpMetrics);
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Software Development Engineer (SDE-1)');
  const [fileError, setFileError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);

  const latestReport = resumeService.getLatestReport();

  const handleFilePicked = (file) => {
    setFileError('');
    const check = validateResumeFile(file);
    if (!check.valid) {
      setFileError(check.error);
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFilePicked(file);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setFileError('Please select a valid PDF or DOCX resume before analyzing.');
      return;
    }
    setAnalyzing(true);
    setProgress(25);
    const timer = setInterval(() => {
      setProgress((p) => (p < 85 ? p + 15 : p));
    }, 150);

    try {
      const report = await resumeService.analyzeResume(selectedFile, targetRole);
      clearInterval(timer);
      setProgress(100);
      bumpMetrics();
      showToast({
        title: 'Sample Resume Analysis Complete',
        description: `Generated ATS demonstration report for ${report.fileName}.`,
        type: 'success',
      });
      navigate('/student/resume/report', { state: { report } });
    } catch (err) {
      clearInterval(timer);
      setFileError(err.message || 'Resume validation failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <DemoBanner
        title="Simulated Resume Diagnostics (Gemini Ready)"
        description="File type (.pdf/.docx) and size (<= 5 MB) are validated locally. The generated ATS score and feedback are clearly labelled sample analysis results, not real Gemini API parsing."
      />

      <Card>
        <CardHeader
          title="Upload Resume for Analysis"
          subtitle="Accepted formats: PDF (.pdf) or Word (.docx) up to 5 MB."
          action={
            latestReport && (
              <Link to="/student/resume/report">
                <Button variant="outline" size="sm" leftIcon={<FileSearch className="h-4 w-4" />}>
                  View Latest Report
                </Button>
              </Link>
            )
          }
        />

        <div className="space-y-5">
          <Input
            label="Target Job Role"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="Software Development Engineer (SDE-1)"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
              dragActive
                ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30'
                : 'border-slate-300 dark:border-slate-700 hover:border-brand-400'
            }`}
          >
            <UploadCloud className="h-10 w-10 text-brand-600 dark:text-brand-400 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Drag and drop your resume here
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Supports .pdf and .docx files up to 5 MB
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              aria-label="Upload resume file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFilePicked(f);
              }}
            />
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => fileInputRef.current?.click()}
            >
              Browse Files
            </Button>
          </div>

          {fileError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{fileError}</span>
            </div>
          )}

          {selectedFile && (
            <div className="surface-subtle p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatBytes(selectedFile.size)} • Validated locally
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Trash2 className="h-4 w-4 text-red-500" />}
                onClick={() => {
                  setSelectedFile(null);
                  setFileError('');
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
              >
                Remove
              </Button>
            </div>
          )}

          {analyzing && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>Simulating ATS & section evaluation...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-brand-600 transition-all duration-150" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              variant="primary"
              loading={analyzing}
              disabled={!selectedFile}
              onClick={handleAnalyze}
            >
              Generate Sample Analysis Report
            </Button>
          </div>
        </div>
      </Card>

      {latestReport && (
        <Card>
          <CardHeader title="Latest Saved Resume Report" subtitle={`Analyzed ${formatDateTime(latestReport.analyzedAt)}`} />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{latestReport.fileName}</p>
                <p className="text-xs text-slate-500">
                  Overall Score: {latestReport.overallScore}/100 • ATS Readability: {latestReport.atsReadability}%
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="brand">Sample Analysis</Badge>
              <Link to="/student/resume/report">
                <Button variant="outline" size="sm">Open Report</Button>
              </Link>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
