import { useCallback, useEffect, useState } from 'react';
import { Download, Eye, FileCheck2, Search, Send, UserX } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AnimatedCounter, EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge, BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { EmptyState, ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { adminService } from '@/services/adminService';
import { communicationService } from '@/services/communicationService';
import { resumeService } from '@/services/resumeService';
import {
  CohortStudentRecord,
  ResumeFeedback,
  ResumeReviewStatus,
  ResumeVersionRecord,
} from '@/types/domain';
import { formatBytes, formatDateTime } from '@/utils/formatters';

function reviewTone(status: ResumeReviewStatus): BadgeTone {
  switch (status) {
    case 'Newly Submitted':
      return 'acid';
    case 'Under Review':
      return 'warning';
    case 'Revision Requested':
      return 'error';
    case 'Feedback Sent':
    case 'Reviewed':
      return 'success';
  }
}

export function AdminResumesPage() {
  const { showToast } = useToast();
  const [versions, setVersions] = useState<ResumeVersionRecord[]>([]);
  const [feedback, setFeedback] = useState<ResumeFeedback[]>([]);
  const [students, setStudents] = useState<CohortStudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<ResumeVersionRecord | null>(null);
  const [overallFeedback, setOverallFeedback] = useState('');
  const [strengthsText, setStrengthsText] = useState('');
  const [improvementsText, setImprovementsText] = useState('');
  const [suggestionsText, setSuggestionsText] = useState('');
  const [nextStatus, setNextStatus] = useState<ResumeReviewStatus>('Feedback Sent');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [resData, overview] = await Promise.all([
        resumeService.getAdminResumeOverview(),
        adminService.getOverview('all'),
      ]);
      setVersions(resData.versions);
      setFeedback(resData.feedback);
      setStudents(overview.students);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load resumes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const studentIdsWithResumes = new Set(versions.map((v) => v.studentId));
  const studentsWithoutResumes = students.filter((s) => !studentIdsWithResumes.has(s.id));

  const awaitingCount = versions.filter(
    (v) => v.isActive && (v.reviewStatus === 'Newly Submitted' || v.reviewStatus === 'Under Review')
  ).length;
  const reviewedCount = versions.filter(
    (v) => v.reviewStatus === 'Reviewed' || v.reviewStatus === 'Feedback Sent'
  ).length;

  const filtered = versions.filter((v) => {
    if (activeOnly && !v.isActive) return false;
    if (statusFilter !== 'All' && v.reviewStatus !== statusFilter) return false;
    const term = search.trim().toLowerCase();
    return (
      !term ||
      v.studentName.toLowerCase().includes(term) ||
      v.fileName.toLowerCase().includes(term) ||
      v.targetRole.toLowerCase().includes(term)
    );
  });

  const openReviewModal = (rv: ResumeVersionRecord) => {
    setReviewTarget(rv);
    setOverallFeedback('');
    setStrengthsText(rv.report.strengths.join('\n'));
    setImprovementsText(rv.report.weaknesses.join('\n'));
    setSuggestionsText(rv.report.recommendations.join('\n'));
    setNextStatus('Feedback Sent');
  };

  const handleDownloadResume = (rv: ResumeVersionRecord) => {
    if (rv.previewDataUrl) {
      const a = document.createElement('a');
      a.href = rv.previewDataUrl;
      a.download = rv.fileName;
      a.click();
    } else {
      const summaryText = [
        `Candidate: ${rv.studentName} (${rv.studentEmail})`,
        `File: ${rv.fileName} (v${rv.version})`,
        `Target Role: ${rv.targetRole}`,
        `Simulated ATS Score: ${rv.report.overallScore}/100`,
        `Detected Skills: ${rv.report.technicalSkillsDetected.join(', ')}`,
      ].join('\n');
      const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${rv.fileName}-summary.txt`;
      a.click();
      URL.revokeObjectURL(url);
    }
    showToast({ title: 'Authorized Resume Export Started', type: 'info' });
  };

  const handleSubmitReview = async () => {
    if (!reviewTarget) return;
    setSubmitting(true);
    try {
      await resumeService.submitAdminResumeFeedback({
        resumeId: reviewTarget.id,
        overallFeedback,
        strengths: strengthsText.split('\n').filter(Boolean),
        improvements: improvementsText.split('\n').filter(Boolean),
        suggestions: suggestionsText.split('\n').filter(Boolean),
        status: nextStatus,
      });
      setReviewTarget(null);
      showToast({
        title: `Resume Review (${nextStatus})`,
        description: 'Feedback persisted and Student notified.',
        type: 'success',
      });
      await load();
    } catch (err) {
      showToast({
        title: 'Review Validation Error',
        description: err instanceof Error ? err.message : 'Error',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const remindMissingStudent = async (s: CohortStudentRecord) => {
    await communicationService.dispatchAdminMessage({
      recipientId: s.id,
      type: 'resume_review',
      title: 'Action Required: Upload Your Resume',
      message: 'Please upload your latest PDF or DOCX resume in the Resume module so placement reviewers can return feedback.',
      classification: 'Action Required',
      actionRequired: true,
    });
    showToast({ title: `Reminder Sent to ${s.fullName}`, type: 'success' });
  };

  const targetVersionHistory = reviewTarget
    ? versions.filter((v) => v.studentId === reviewTarget.studentId)
    : [];
  const targetFeedbackHistory = reviewTarget
    ? feedback.filter((f) => f.studentId === reviewTarget.studentId)
    : [];

  return (
    <div className="space-y-6">
      <EditorialReveal>
        <SectionHeading
          eyebrow="Student Resources / Version-Preserved Repository"
          title="Resume Management & Review Center"
          subtitle="Review newly submitted versions, inspect ATS diagnostics & PDF previews, preserve full version history, and dispatch feedback."
        />
      </EditorialReveal>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Total Versions</p>
          <p className="font-mono text-2xl font-bold text-chalk mt-1"><AnimatedCounter value={versions.length} /></p>
        </Panel>
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Awaiting Review</p>
          <p className="font-mono text-2xl font-bold text-semantic-warning mt-1"><AnimatedCounter value={awaitingCount} /></p>
        </Panel>
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Reviewed / Feedback</p>
          <p className="font-mono text-2xl font-bold text-acidtext mt-1"><AnimatedCounter value={reviewedCount} /></p>
        </Panel>
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Students Without Resumes</p>
          <p className="font-mono text-2xl font-bold text-copper mt-1"><AnimatedCounter value={studentsWithoutResumes.length} /></p>
        </Panel>
      </div>

      {studentsWithoutResumes.length > 0 && (
        <Panel surface="charcoal" className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-wider text-copper flex items-center gap-2">
            <UserX className="h-4 w-4" /> Students Without Uploaded Resumes ({studentsWithoutResumes.length})
          </p>
          <div className="flex flex-wrap gap-3">
            {studentsWithoutResumes.map((s) => (
              <div key={s.id} className="rounded border border-bordergrey bg-carbon px-3 py-2 flex items-center gap-3 text-xs">
                <div>
                  <p className="font-medium text-chalk">{s.fullName}</p>
                  <p className="text-ash">{s.department}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => remindMissingStudent(s)}>
                  Remind
                </Button>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <Input
          label="Search Student or Filename"
          placeholder="Meera, PDF, Systems..."
          leftIcon={<Search className="h-4 w-4" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          label="Review Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={['All', 'Newly Submitted', 'Under Review', 'Reviewed', 'Feedback Sent', 'Revision Requested']}
        />
        <label className="flex items-center gap-2.5 rounded border border-bordergrey bg-carbon px-3 py-2.5 text-xs text-chalk cursor-pointer">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
          />
          <span>Show Current Active Versions Only</span>
        </label>
      </Panel>

      <Panel className="space-y-3">
        {filtered.length === 0 ? (
          <EmptyState title="No resume submissions match your filter" />
        ) : (
          filtered.map((rv) => (
            <div key={rv.id} className="rounded border border-bordergrey bg-carbon p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-acidtext" />
                  <span className="text-sm font-semibold text-chalk">{rv.studentName}</span>
                  <Badge tone={rv.isActive ? 'acid' : 'neutral'}>
                    v{rv.version} {rv.isActive ? '• Current Active' : '• Historical'}
                  </Badge>
                  <Badge tone={reviewTone(rv.reviewStatus)}>{rv.reviewStatus}</Badge>
                </div>
                <p className="text-xs text-chalk truncate">{rv.fileName}</p>
                <p className="font-mono text-[11px] text-ash">
                  {formatBytes(rv.fileSize)} • ATS {rv.report.overallScore}/100 • Target: {rv.targetRole} • {formatDateTime(rv.uploadedAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={() => handleDownloadResume(rv)}>
                  Export
                </Button>
                <Button variant="acid" size="sm" leftIcon={<Eye className="h-3.5 w-3.5" />} onClick={() => openReviewModal(rv)}>
                  Inspect & Review
                </Button>
              </div>
            </div>
          ))
        )}
      </Panel>

      {/* Resume Preview + Version History + Review Workflow Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewTarget ? `${reviewTarget.studentName} — ${reviewTarget.fileName} (v${reviewTarget.version})` : 'Resume Review'}
      >
        {reviewTarget && (
          <div className="space-y-4 max-h-[78vh] overflow-y-auto pr-1">
            <div className="rounded border border-bordergrey bg-carbon p-3 text-xs space-y-1.5">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-semibold text-chalk">ATS Compatibility: {reviewTarget.report.atsCompatibility}%</span>
                <span className="font-mono text-acidtext font-bold">Overall: {reviewTarget.report.overallScore}/100</span>
              </div>
              <p className="text-ash">Detected: {reviewTarget.report.technicalSkillsDetected.join(', ')}</p>
              <p className="text-ash">Missing Keywords: {reviewTarget.report.missingKeywords.join(', ')}</p>
            </div>

            {reviewTarget.previewDataUrl && reviewTarget.mimeType === 'application/pdf' ? (
              <iframe
                title={`Preview of ${reviewTarget.fileName}`}
                src={reviewTarget.previewDataUrl}
                className="w-full h-56 rounded border border-bordergrey bg-white"
              />
            ) : (
              <div className="rounded border border-bordergrey bg-elevated p-3 text-xs text-ash">
                Document preview metadata ready ({reviewTarget.fileName}, {formatBytes(reviewTarget.fileSize)}). Binary DOCX/large files can be exported safely via the Export button.
              </div>
            )}

            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase text-copper">Version History ({targetVersionHistory.length})</p>
              <div className="flex flex-wrap gap-2">
                {targetVersionHistory.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => openReviewModal(h)}
                    className={`rounded border px-2.5 py-1 text-xs ${
                      h.id === reviewTarget.id ? 'border-acidtext bg-acid/30 text-chalk' : 'border-bordergrey bg-carbon text-ash'
                    }`}
                  >
                    v{h.version} ({h.reviewStatus})
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-bordergrey">
              <Select
                label="Update Review Status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as ResumeReviewStatus)}
                options={['Under Review', 'Reviewed', 'Feedback Sent', 'Revision Requested']}
              />
              <div>
                <label className="block text-xs font-mono uppercase text-ash mb-1">Overall Review Feedback</label>
                <textarea
                  rows={3}
                  value={overallFeedback}
                  onChange={(e) => setOverallFeedback(e.target.value)}
                  placeholder="Enter specific resume feedback for the candidate..."
                  className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-xs sm:text-sm text-chalk"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-ash mb-1">Strengths (one per line)</label>
                  <textarea
                    rows={3}
                    value={strengthsText}
                    onChange={(e) => setStrengthsText(e.target.value)}
                    className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-xs text-chalk"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-ash mb-1">Improvements (one per line)</label>
                  <textarea
                    rows={3}
                    value={improvementsText}
                    onChange={(e) => setImprovementsText(e.target.value)}
                    className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-xs text-chalk"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-ash mb-1">Actionable Suggestions (one per line)</label>
                <textarea
                  rows={2}
                  value={suggestionsText}
                  onChange={(e) => setSuggestionsText(e.target.value)}
                  className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-xs text-chalk"
                />
              </div>
            </div>

            {targetFeedbackHistory.length > 0 && (
              <div className="pt-2 border-t border-bordergrey space-y-1.5">
                <p className="font-mono text-[10px] uppercase text-ash">Prior Feedback Sent</p>
                {targetFeedbackHistory.map((f) => (
                  <div key={f.id} className="rounded border border-bordergrey bg-carbon p-2.5 text-xs">
                    <p className="text-chalk">{f.overallFeedback}</p>
                    <p className="font-mono text-[10px] text-ash mt-0.5">v{f.resumeVersion} • {f.status} • {formatDateTime(f.createdAt)}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setReviewTarget(null)}>Cancel</Button>
              <Button variant="acid" loading={submitting} leftIcon={<Send className="h-3.5 w-3.5" />} onClick={handleSubmitReview}>
                Submit Feedback & Notify
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
